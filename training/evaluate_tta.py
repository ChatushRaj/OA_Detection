"""Evaluate trained weights on the test split, with and without 3-way test-time augmentation.

TTA scores every X-ray three times - original, horizontally flipped, and resized to
240 px then centre-cropped to 224 px - and averages the three sets of logits. This is
the evaluation behind the 80.05 % result in the final experiment notebook.

Usage:
    python training/evaluate_tta.py --weights best_effnetv2s_msccm.pth \
        --test "<dataset>/Knee Osteoarthritis Dataset/test" [--out results_tta.json]
"""
import argparse
import json

import torch
import torch.nn as nn
from torch.utils.data import DataLoader
from torchvision import datasets, transforms
from torchvision.models import efficientnet_v2_s

CLASS_NAMES = ["Healthy", "Doubtful", "Minimal", "Moderate", "Severe"]
NORMALIZE = transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])


class MSCCM(nn.Module):
    def __init__(self, channels, reduction=16):
        super().__init__()
        self.conv1 = nn.Conv2d(channels, channels, 1)
        self.conv3 = nn.Conv2d(channels, channels, 3, padding=1)
        self.conv5 = nn.Conv2d(channels, channels, 5, padding=2)
        self.relu = nn.ReLU(inplace=True)
        self.fc1 = nn.Linear(channels, channels // reduction)
        self.fc2 = nn.Linear(channels // reduction, channels)
        self.sigmoid = nn.Sigmoid()

    def forward(self, x):
        x = self.relu(self.conv1(x) + self.conv3(x) + self.conv5(x))
        b, c, _, _ = x.size()
        attn = self.sigmoid(self.fc2(self.relu(self.fc1(torch.mean(x, dim=[2, 3]))))).view(b, c, 1, 1)
        return x * attn


class EfficientNetV2S_MSCCM(nn.Module):
    def __init__(self, num_classes=5):
        super().__init__()
        base = efficientnet_v2_s(weights=None)  # weights come from the checkpoint
        self.features = base.features
        self.msccm = MSCCM(channels=160)
        self.pool = base.avgpool
        self.classifier = nn.Linear(1280, num_classes)

    def forward(self, x):
        used = False
        for block in self.features:
            x = block(x)
            if not used and x.shape[1] == 160:
                x = self.msccm(x)
                used = True
        return self.classifier(torch.flatten(self.pool(x), 1))


VIEWS = {
    "original": transforms.Compose([transforms.Grayscale(3), transforms.Resize((224, 224)),
                                    transforms.ToTensor(), NORMALIZE]),
    "hflip": transforms.Compose([transforms.Grayscale(3), transforms.Resize((224, 224)),
                                 transforms.RandomHorizontalFlip(p=1.0), transforms.ToTensor(), NORMALIZE]),
    "scale_crop": transforms.Compose([transforms.Grayscale(3), transforms.Resize((240, 240)),
                                      transforms.CenterCrop(224), transforms.ToTensor(), NORMALIZE]),
}


def confusion(labels, preds, n=5):
    cm = [[0] * n for _ in range(n)]
    for t, p in zip(labels, preds):
        cm[t][p] += 1
    return cm


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--weights", required=True)
    ap.add_argument("--test", required=True, help="test folder with class sub-folders 0-4")
    ap.add_argument("--out", default="results_tta.json")
    ap.add_argument("--batch-size", type=int, default=32)
    args = ap.parse_args()

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    model = EfficientNetV2S_MSCCM().to(device)
    model.load_state_dict(torch.load(args.weights, map_location=device, weights_only=True), strict=True)
    model.eval()

    loaders = [DataLoader(datasets.ImageFolder(args.test, transform=t), batch_size=args.batch_size,
                          shuffle=False, num_workers=2) for t in VIEWS.values()]
    logits_single, logits_tta, labels = [], [], []
    with torch.no_grad():
        for batches in zip(*loaders):
            outs = [model(x.to(device)) for x, _ in batches]
            logits_single.append(outs[0].cpu())
            logits_tta.append((sum(outs) / len(outs)).cpu())
            labels.extend(batches[0][1].tolist())

    result = {"test_images": len(labels)}
    for name, logits in (("single_view", logits_single), ("tta_3way", logits_tta)):
        preds = torch.cat(logits).argmax(1).tolist()
        cm = confusion(labels, preds)
        acc = sum(cm[i][i] for i in range(5)) / len(labels)
        result[name] = {"accuracy": round(acc, 4), "confusion_matrix": cm,
                        "per_class_accuracy": {CLASS_NAMES[i]: round(cm[i][i] / max(1, sum(cm[i])), 4) for i in range(5)}}
        print(f"{name:12s} accuracy: {acc * 100:.2f}%")
    with open(args.out, "w") as f:
        json.dump(result, f, indent=2)
    print("Saved", args.out)


if __name__ == "__main__":
    main()
