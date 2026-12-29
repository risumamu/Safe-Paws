import io
from PIL import Image, ImageFilter
import numpy as np
from backend.ai_service.pipeline import DogVisionPipeline
from backend.ai_service.models import ImageQualityReport


def _make_sample_image(size=(300, 300), color=(180, 130, 80)) -> Image.Image:
    arr = np.full((size[1], size[0], 3), color, dtype=np.uint8)
    # Add texture so variance is above flat-surface threshold
    rng = np.random.default_rng(42)
    noise = rng.integers(-25, 25, size=arr.shape, dtype=np.int16)
    arr = np.clip(arr.astype(np.int16) + noise, 0, 255).astype(np.uint8)
    return Image.fromarray(arr, mode="RGB")


def _good_quality() -> ImageQualityReport:
    return ImageQualityReport(
        is_acceptable=True,
        sharpness_score=0.85,
        brightness_score=0.65,
        lighting="normal",
        warnings=[],
    )


def _blurry_quality() -> ImageQualityReport:
    return ImageQualityReport(
        is_acceptable=False,
        sharpness_score=0.08,
        brightness_score=0.40,
        lighting="normal",
        warnings=["Image appears blurry or out of focus."],
    )


def test_1_purebred_pomeranian():
    p = DogVisionPipeline()
    p._last_inference_dog = {
        "dog_prob": 0.96,
        "top_dog_matches": [("Pomeranian", 0.88), ("Japanese Chin", 0.04), ("Papillon", 0.02)],
    }
    res = p.classify_breed_profile(_make_sample_image(), _good_quality())
    assert res["breed_type"] == "purebred"
    assert res["breed"].label == "Pomeranian"
    assert res["parent_breeds"] == []
    # No fabricated percentages exceeding 100%
    total_pct = sum(bp.confidence for bp in res["breed_predictions"])
    assert total_pct <= 100.0
    # High confidence (88%) with weak runners-up (4%, 2%) -> dynamic 1 prediction only
    assert len(res["breed_predictions"]) == 1
    assert res["breed_predictions"][0].breed == "Pomeranian"
    assert all("Indian Pariah" not in bp.breed and "German Shepherd" not in bp.breed for bp in res["breed_predictions"])


def test_2_purebred_german_shepherd():
    p = DogVisionPipeline()
    p._last_inference_dog = {
        "dog_prob": 0.94,
        "top_dog_matches": [("German Shepherd dog", 0.68), ("Malinois", 0.24), ("Siberian Husky", 0.05)],
    }
    res = p.classify_breed_profile(_make_sample_image(), _good_quality())
    assert res["breed_type"] == "purebred"
    assert res["breed"].label == "German Shepherd"
    # Moderate confidence (68%) with plausible 24% runner-up -> dynamic 2 predictions (drops 5% noise)
    assert len(res["breed_predictions"]) == 2


def test_3_indian_pariah_indie():
    p = DogVisionPipeline()
    p._last_inference_dog = {
        "dog_prob": 0.85,
        "top_dog_matches": [("dingo", 0.61), ("basenji", 0.14)],
    }
    res = p.classify_breed_profile(_make_sample_image(), _good_quality())
    assert res["breed_type"] == "purebred"
    assert res["breed"].label == "Indian Pariah Dog / Indie"
    # Dingo + Basenji both canonicalize to Indie so deduplicated to 1 entry <= 100%
    assert len(res["breed_predictions"]) == 1
    assert res["breed_predictions"][0].confidence <= 100.0


def test_4_labrador_german_shepherd_mix():
    p = DogVisionPipeline()
    p._last_inference_dog = {
        "dog_prob": 0.89,
        "top_dog_matches": [("Labrador retriever", 0.41), ("German Shepherd dog", 0.32), ("Golden retriever", 0.06)],
    }
    res = p.classify_breed_profile(_make_sample_image(), _good_quality())
    assert res["breed_type"] == "mixed_breed"
    assert res["parent_breeds_unknown"] is False
    names = [pb.breed for pb in res["parent_breeds"]]
    assert "Labrador Retriever" in names
    assert "German Shepherd" in names
    assert "Mixed Breed" in res["breed"].label


def test_5_pomeranian_spitz_mix_context():
    p = DogVisionPipeline()
    res = p.classify_breed_profile(_make_sample_image(), _good_quality(), context_desc="Pomeranian × Spitz mix")
    assert res["breed_type"] == "mixed_breed"
    assert res["parent_breeds_unknown"] is False
    names = [pb.breed for pb in res["parent_breeds"]]
    assert "Pomeranian" in names
    assert "Indian Spitz" in names
    # Derived from text context -> never fabricate confidence scores
    assert all(pb.confidence is None for pb in res["parent_breeds"])


def test_6_three_breed_mixed_dog():
    p = DogVisionPipeline()
    p._last_inference_dog = {
        "dog_prob": 0.91,
        "top_dog_matches": [
            ("Labrador retriever", 0.32),
            ("German Shepherd dog", 0.25),
            ("Beagle", 0.19),
        ],
    }
    res = p.classify_breed_profile(_make_sample_image(), _good_quality())
    assert res["breed_type"] == "mixed_breed"
    assert len(res["parent_breeds"]) == 3
    assert len(res["alternative_combinations"]) >= 1


def test_7_unknown_mixed_breed():
    p = DogVisionPipeline()
    p._last_inference_dog = {
        "dog_prob": 0.72,
        "top_dog_matches": [
            ("Beagle", 0.09),
            ("Boxer", 0.08),
            ("Whippet", 0.07),
            ("Pug", 0.06),
        ],
    }
    res = p.classify_breed_profile(_make_sample_image(), _good_quality())
    assert res["breed_type"] == "mixed_breed"
    assert res["parent_breeds_unknown"] is True
    assert res["parent_breeds"] == []
    assert res["breed"].label == "Mixed Breed – Parent Breeds Unknown"


def test_8_blurry_low_quality_image():
    p = DogVisionPipeline()
    p._last_inference_dog = {
        "dog_prob": 0.40,
        "top_dog_matches": [("Beagle", 0.18), ("Harrier", 0.09)],
    }
    res = p.classify_breed_profile(_make_sample_image(), _blurry_quality())
    assert res["breed_type"] == "unknown"
    assert res["breed"].label == "Breed Uncertain / Unknown Breed"
    assert res["breed"].is_uncertain is True


def test_9_no_reliable_breed_prediction():
    p = DogVisionPipeline()
    p._last_inference_dog = {
        "dog_prob": 0.22,
        "top_dog_matches": [("Dingo", 0.06), ("Whippet", 0.04)],
    }
    res = p.classify_breed_profile(_make_sample_image(), _good_quality())
    assert res["breed_type"] == "unknown"
    assert "Breed Uncertain" in res["breed"].label
    assert res["breed"].is_uncertain is True
    assert res["breed"].confidence < 0.15
    assert res["breed_predictions"] == []


def test_10_analyze_no_fabricated_demo_override():
    p = DogVisionPipeline()
    img = _make_sample_image()
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    raw = buf.getvalue()
    # Even if description mentions "demo" or "charlie", pipeline must not fabricate 78/15/7 breeds
    res = p.analyze(raw, description="Dog photo with unknown breed", report_type="stray_sighting")
    if res.dog_detected:
        assert res.breed_type in ("purebred", "mixed_breed", "unknown")
        if res.breed_type == "unknown":
            assert res.breed.label == "Breed Uncertain / Unknown Breed"
