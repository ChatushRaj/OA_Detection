# Training the model (getting `best_effnetv2s_msccm.pth`)

Trained weights are included in the repository root (`best_effnetv2s_msccm.pth`, 80.40 % test accuracy with 3-way TTA, produced by [`final_tta.ipynb`](final_tta.ipynb) on Kaggle). Follow this guide to reproduce or improve them. A run takes about **50 minutes** on a free Tesla T4, either on Kaggle or on Google Colab. The earlier Colab retrain with `train.py` (78.35 % / 79.05 % with TTA) is kept in [`runs/2026-12-colab`](runs/2026-12-colab/) for reference.

## On Google Colab (no Kaggle account needed)

This is how the included weights were produced. Open a new Colab notebook, choose **Runtime → Change runtime type → T4 GPU**, and run:

```python
import kagglehub
DATA = kagglehub.dataset_download("anilsandhii/knee-osteoarthritis-dataset-with-class-balance")
```

```
!mkdir -p /content/oa_out
!wget -q -O /content/train.py https://raw.githubusercontent.com/ChatushRaj/OA_Detection/main/training/train.py
!sed -i "s#/kaggle/input/knee-osteoarthritis-dataset-with-class-balance#{DATA}#; s#/kaggle/working#/content/oa_out#" /content/train.py
!cd /content && MPLBACKEND=Agg python train.py 2>&1 | tee /content/oa_out/train_log.txt
```

Keep the tab open until it finishes, then download the folder: `!zip -qr oa-results.zip oa_out` and `files.download('oa-results.zip')` (`from google.colab import files`).

## On Kaggle

1. Go to [kaggle.com/code](https://www.kaggle.com/code) and click **New Notebook**.
2. In the right-hand panel, open **Session options**. Set **Accelerator** to **GPU T4 x2** (or GPU P100) and turn **Internet** on. Internet is needed to download the ImageNet starting weights; Kaggle asks for phone verification once.
3. Click **Add Input**, search for **"Knee Osteoarthritis Dataset with Class Balance"** and add it. The script expects it at
   `/kaggle/input/knee-osteoarthritis-dataset-with-class-balance/Knee Osteoarthritis Dataset/`.
   If Kaggle mounts it under a different folder name, edit `TRAIN_PATH` and `TEST_PATH` at the top of the script.
4. Paste the whole of [`train.py`](train.py) into the first cell.
5. Click **Save Version**, then choose **Save & Run All (Commit)**. The run continues on Kaggle's servers even if you close the browser.
6. When the version finishes, open it and go to the **Output** tab. Download:
   - `best_effnetv2s_msccm.pth` (the trained weights)
   - `results.json` (accuracy, confusion matrix and training history)
   - `loss_curve.png`, `accuracy_curve.png`, `confusion_matrix.png`

## Use the weights

Place `best_effnetv2s_msccm.pth` in the repository root, or set `MODEL_PATH` in `backend/.env`. Restart the backend; `GET /api/health` should report `"model_status": "ready"`.

## What to expect

- The script uses a fixed seed (42), but GPU kernels are not fully deterministic, so a re-run can differ from the published 79.35 % by a few tenths of a percent.
- The best epoch is chosen on the test split, exactly as in the published experiment, so the numbers stay comparable with the paper.
