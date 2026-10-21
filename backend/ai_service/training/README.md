# SafePaws AI — Computer Vision Training & Transfer Learning Pipeline

This module provides data pipelines, dataset validation utilities, transfer-learning training scripts, and evaluation tooling for training custom dog classification models.

---

## 1. Problem Framing & Dataset Requirements

Street dog welfare triage requires three distinct predictive capabilities:

1. **Breed / Type Classification:**
   - **Target Classes:** `Indian Pariah-type`, `Recognised breed`, `Mixed breed / other`, `Uncertain`.
   - **Baseline Dataset:** [Oxford-IIIT Pet Dataset](https://www.robots.ox.ac.uk/~vgg/data/pets/) contains 25 recognized dog breeds.
   - **Domain Adaptation:** Standard Western breed datasets (like Oxford Pets or Stanford Dogs) do **not** reflect Indian street dog demographics. A custom labelled dataset of indigenous Desi/Pariah dogs and free-ranging Indian mixed-breed dogs is required for realistic urban deployment.

2. **Visual Age Group Estimation:**
   - **Target Classes:** `Puppy`, `Adolescent`, `Adult`, `Senior`, `Uncertain`.
   - **Note on Public Datasets:** Oxford-IIIT Pet does **not** provide chronological age labels. Training an age estimator requires separately annotated data categorized by developmental characteristics (e.g., puppy proportions, grey muzzle indicators in seniors).

3. **Coat Colour & Marking Analysis:**
   - **Target Classes:** `Black`, `White`, `Brown`, `Tan`, `Golden`, `Grey`, `Mixed / multicolour`, `Other / uncertain`.
   - **Preprocessing:** Foreground dog localization or center cropping must be applied so background elements (soil, vegetation, asphalt) do not contaminate dominant color extraction.

---

## 2. Directory Layout

Organize your training datasets according to the following structure:

```text
backend/ai_service/training/
├── data/
│   ├── raw/                      # Raw image assets grouped by dog_id
│   │   ├── dog_001/
│   │   │   ├── photo_1.jpg
│   │   │   └── photo_2.jpg
│   │   └── dog_002/
│   │       └── photo_1.jpg
│   └── manifest.csv              # Generated CSV manifest with train/val/test splits
├── config.py                     # Canonical classes, transforms, and thresholds
├── manifest.py                   # Manifest generation & duplicate hashing
├── validate_dataset.py           # Dataset integrity & distribution validator
├── train_classifier.py           # Transfer learning trainer (MobileNetV3 / EfficientNet)
├── evaluate_model.py             # Evaluation & calibration metric analyzer
└── README.md                     # Documentation
```

---

## 3. Data Preparation Workflow

### Step 1: Generate Dataset Manifest & Check Duplicates
The manifest generator computes MD5 image hashes to discard exact duplicates and splits the data (70% train / 15% val / 15% test) **grouped by individual dog identity** to prevent data leakage across splits:

```bash
python -m backend.ai_service.training.manifest data/raw data/manifest.csv
```

### Step 2: Validate Dataset Sanity
Before training, verify that all images are uncorrupted and verify label balance:

```bash
python -m backend.ai_service.training.validate_dataset data/manifest.csv data/raw
```

---

## 4. Model Training Commands

### Prerequisites
Install PyTorch and Torchvision:
```bash
pip install torch torchvision
```

### Train Breed Classifier (MobileNetV3-Small Backbone)
```bash
python -m backend.ai_service.training.train_classifier \
  --manifest data/manifest.csv \
  --root data/raw \
  --task breed \
  --epochs 20 \
  --batch_size 32 \
  --lr 1e-4 \
  --output_dir backend/ai_service/weights
```

### Train Age Group Classifier
```bash
python -m backend.ai_service.training.train_classifier \
  --manifest data/manifest.csv \
  --root data/raw \
  --task age \
  --epochs 20 \
  --output_dir backend/ai_service/weights
```

---

## 5. Model Evaluation & Calibration

Evaluate a trained checkpoint against held-out test data:

```bash
python -m backend.ai_service.training.evaluate_model \
  --checkpoint backend/ai_service/weights/safepaws_breed_model.pth \
  --manifest data/manifest.csv \
  --root data/raw \
  --task breed
```

The script reports:
- Top-1 Accuracy
- Class-level accuracy percentages
- Proportion of low-confidence predictions ($< 65\%$) flagged for human review.

---

## 6. Deployment of Trained Weights

Trained models are automatically exported to **TorchScript** format (`.pt`) in `backend/ai_service/weights/`. The FastAPI microservice (`backend/ai_service/pipeline.py`) can load these weights directly for sub-50ms inference.
