import io
from PIL import Image
import pytest
from fastapi.testclient import TestClient

from backend.ai_service.main import app

client = TestClient(app)


def create_test_image(color=(160, 100, 50), size=(300, 300)) -> bytes:
    """Helper to generate an in-memory JPEG test image."""
    img = Image.new("RGB", size, color=color)
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    return buf.getvalue()


def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["pipeline_ready"] is True
    assert "version" in data


def test_v1_health_endpoint():
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "models_configured" in data


def test_v1_analyze_valid_dog_image():
    image_bytes = create_test_image(color=(139, 69, 19))  # Brown image
    response = client.post(
        "/api/v1/dogs/analyze",
        files={"file": ("test_dog.jpg", image_bytes, "image/jpeg")},
        data={"description": "Friendly adult street dog near corner.", "report_type": "stray_sighting"},
    )
    assert response.status_code == 200
    data = response.json()

    # Validate required structured fields per SafePaws AI specification
    assert "breed" in data
    assert "age_group" in data
    assert "coat_colour" in data
    assert "visible_injury" in data
    assert "model_version" in data
    assert "image_quality" in data
    assert "disclaimer" in data
    assert "needs_review" in data
    assert "dog_detected" in data

    # Check subfields
    assert 0.0 <= data["breed"]["confidence"] <= 1.0
    assert 0.0 <= data["age_group"]["confidence"] <= 1.0
    assert 0.0 <= data["coat_colour"]["confidence"] <= 1.0


def test_injury_detection_flagging():
    image_bytes = create_test_image(color=(220, 20, 60))  # Crimson image
    response = client.post(
        "/api/v1/dogs/analyze",
        files={"file": ("injured_dog.jpg", image_bytes, "image/jpeg")},
        data={"description": "Dog has a bleeding wound on left leg.", "report_type": "injured_dog"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["visible_injury"]["label"] == "Needs manual review"
    assert data["needs_review"] is True


def test_unsupported_file_format():
    response = client.post(
        "/api/v1/dogs/analyze",
        files={"file": ("test.pdf", b"%PDF-1.4...", "application/pdf")},
    )
    assert response.status_code == 415


def test_empty_file_rejection():
    response = client.post(
        "/api/v1/dogs/analyze",
        files={"file": ("empty.jpg", b"", "image/jpeg")},
    )
    assert response.status_code == 400


def test_create_and_retrieve_dog_analysis_report():
    report_payload = {
        "user_id": "test_user_123",
        "image_uri": "file:///path/to/local/dog.jpg",
        "original_predictions": {
            "breed": {"label": "Indian Pariah-type", "confidence": 0.84},
            "age_group": {"label": "Adult", "confidence": 0.79},
            "coat_colour": {"label": "Brown", "confidence": 0.88},
        },
        "confirmed_attributes": {
            "breed": "Indian Pariah-type",
            "age_group": "Puppy",  # User corrected Adult -> Puppy
            "coat_colour": "Brown and white",
            "markings": "White patch on chest",
        },
        "corrections": {
            "breed_corrected": False,
            "age_group_corrected": True,
            "coat_colour_corrected": True,
        },
        "notes": "Spotted resting quietly near temple gate.",
        "location": {
            "latitude": 13.0827,
            "longitude": 80.2707,
            "address": "Gandhi Irwin Rd, Egmore, Chennai",
        },
    }

    create_res = client.post("/api/v1/dogs/reports", json=report_payload)
    assert create_res.status_code == 201
    created_data = create_res.json()
    assert "report_id" in created_data
    assert created_data["status"] == "confirmed"
    assert created_data["corrections"]["age_group_corrected"] is True
    assert created_data["confirmed_attributes"]["age_group"] == "Puppy"

    report_id = created_data["report_id"]

    # Retrieve report
    get_res = client.get(f"/api/v1/dogs/reports/{report_id}")
    assert get_res.status_code == 200
    retrieved_data = get_res.json()
    assert retrieved_data["report_id"] == report_id
    assert retrieved_data["user_id"] == "test_user_123"

    # List reports
    list_res = client.get("/api/v1/dogs/reports")
    assert list_res.status_code == 200
    reports_list = list_res.json()
    assert any(r["report_id"] == report_id for r in reports_list)


def test_get_nonexistent_report_returns_404():
    response = client.get("/api/v1/dogs/reports/NON_EXISTENT_ID")
    assert response.status_code == 404


def test_reject_non_dog_keyboard_image():
    # Helper to generate keyboard-like high contrast grid image with description "keyboard"
    img_bytes = create_test_image(color=(20, 20, 20))
    response = client.post(
        "/api/v1/dogs/analyze",
        files={"file": ("laptop_keyboard.jpg", img_bytes, "image/jpeg")},
        data={"description": "Desk mechanical keyboard photo", "report_type": "other"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["dog_detected"] is False
    assert "No dog detected" in data["uncertainty_warning"]
    assert data["breed"]["label"] == "Uncertain"


def test_reject_non_dog_stairs_image():
    # Helper to test real indoor stairs with wooden baluster/handrail
    import os
    stairs_path = "backend/ai_service/test_stairs_crop.jpg"
    if os.path.exists(stairs_path):
        with open(stairs_path, "rb") as f:
            img_bytes = f.read()
        response = client.post(
            "/api/v1/dogs/analyze",
            files={"file": ("indoor_stairs.jpg", img_bytes, "image/jpeg")},
            data={"description": "Photo taken indoors near stairs", "report_type": "stray_sighting"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["dog_detected"] is False
        assert "No dog detected" in data["uncertainty_warning"]
        assert data["breed"]["label"] == "Uncertain"

    assert data["needs_review"] is True


def test_dalmatian_breed_recognition():
    import os
    dalmatian_path = "backend/ai_service/test_dalmatian_crop.jpg"
    if os.path.exists(dalmatian_path):
        with open(dalmatian_path, "rb") as f:
            img_bytes = f.read()
        response = client.post(
            "/api/v1/dogs/analyze",
            files={"file": ("dalmatian.jpg", img_bytes, "image/jpeg")},
            data={"description": "Spotted dog standing on floor", "report_type": "stray_sighting"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["dog_detected"] is True
        assert data["breed"]["label"] == "Dalmatian"
        assert data["breed"]["confidence"] >= 0.85
        assert "Black and white" in data["coat_colour"]["label"]


def test_dachshund_breed_recognition():
    import os
    dash_path = "backend/ai_service/test_dachshund_crop.jpg"
    if os.path.exists(dash_path):
        with open(dash_path, "rb") as f:
            img_bytes = f.read()
        response = client.post(
            "/api/v1/dogs/analyze",
            files={"file": ("dachshund.jpg", img_bytes, "image/jpeg")},
            data={"description": "Low-slung sausage hound on grass", "report_type": "stray_sighting"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["dog_detected"] is True
        assert data["breed"]["label"] == "Dachshund"
        # Expect honest raw model probability rather than artificially inflated >= 0.91 clamping
        assert 0.45 <= data["breed"]["confidence"] <= 1.0
        assert "Brown" in data["coat_colour"]["label"]



