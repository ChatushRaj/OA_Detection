# Training the model (getting `best_effnetv2s_msccm.pth`)

The trained weights are not stored in this repository. Running `train.py` once on a free Kaggle GPU produces them. The original run took about **48 minutes** on a Kaggle Tesla T4.

## On Kaggle (free GPU)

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
