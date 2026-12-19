import base64
import io
from unittest.mock import MagicMock, patch

from PIL import Image

from app.utils.image_ocr import ImageOCR


def _make_test_image_bytes() -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", (64, 32), color="white").save(buf, format="PNG")
    return buf.getvalue()


def test_extract_paddle_lines_v2_and_v3():
    v2_raw = [
        [
            [[[0, 0], [10, 0], [10, 10], [0, 10]], ("नेपाल समाचार शीर्षक", 0.95)],
            [[[0, 12], [10, 12], [10, 22], [0, 22]], ("विस्तृत विवरण यहाँ छ", 0.91)],
        ]
    ]
    assert ImageOCR._extract_paddle_lines(v2_raw) == [
        ("नेपाल समाचार शीर्षक", 0.95),
        ("विस्तृत विवरण यहाँ छ", 0.91),
    ]

    v3_raw = [
        {
            "rec_texts": ["Breaking News Headline", "Body paragraph text"],
            "rec_scores": [0.98, 0.92],
        }
    ]
    assert ImageOCR._extract_paddle_lines(v3_raw) == [
        ("Breaking News Headline", 0.98),
        ("Body paragraph text", 0.92),
    ]


def test_mistral_primary_skips_paddleocr(monkeypatch):
    monkeypatch.delenv("AI_API_KEY", raising=False)
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("MISTRAL_API_KEY", raising=False)
    monkeypatch.setenv("PADDLEOCR_LANGS", "ne,en")

    ocr = ImageOCR()
    ocr.mistral_enabled = True
    ocr.paddleocr_available = True
    ocr.enabled = True

    with patch.object(
        ocr,
        "_call_mistral_ocr",
        return_value={
            "title": "Mistral Headline",
            "text": "Mistral body text",
            "source": "NOT_FOUND",
            "date": "NOT_FOUND",
            "extraction_success": True,
            "ocr_engine": "mistral",
        },
    ) as mock_mistral, patch.object(ocr, "_call_paddleocr") as mock_paddle:
        res = ocr.extract_text_from_image(_make_test_image_bytes(), "image/png")

    assert res["extraction_success"] is True
    assert res["ocr_engine"] == "mistral"
    mock_mistral.assert_called_once()
    mock_paddle.assert_not_called()


def test_falls_back_to_paddleocr_and_picks_best_language(monkeypatch):
    monkeypatch.delenv("AI_API_KEY", raising=False)
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("MISTRAL_API_KEY", raising=False)
    monkeypatch.setenv("PADDLEOCR_LANGS", "ne,en")

    ocr = ImageOCR()
    ocr.mistral_enabled = True
    ocr.paddleocr_available = True
    ocr.enabled = True

    ne_reader = MagicMock()
    ne_reader.predict.return_value = [
        {"rec_texts": ["यो नेपाली समाचारको मुख्य शीर्षक हो"], "rec_scores": [0.96]}
    ]
    en_reader = MagicMock()
    en_reader.predict.return_value = [
        {"rec_texts": ["abc"], "rec_scores": [0.30]}
    ]

    readers = {"ne": ne_reader, "en": en_reader}

    with patch.object(
        ocr,
        "_call_mistral_ocr",
        return_value={"extraction_success": False},
    ), patch.object(ocr, "_get_paddleocr_reader", side_effect=lambda lang: readers[lang]):
        img_b64 = base64.b64encode(_make_test_image_bytes()).decode("utf-8")
        res = ocr.extract_from_base64(img_b64, "image/png")

    assert res["extraction_success"] is True
    assert res["ocr_engine"] == "paddleocr:ne"
    assert "नेपाली समाचार" in res["title"]


def test_gemini_vision_primary_skips_mistral_and_paddle(monkeypatch):
    monkeypatch.delenv("AI_API_KEY", raising=False)
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("MISTRAL_API_KEY", raising=False)

    ocr = ImageOCR()
    ocr.gemini_enabled = True
    ocr.mistral_enabled = True
    ocr.paddleocr_available = True
    ocr.enabled = True

    with patch.object(
        ocr,
        "_call_gemini_vision",
        return_value={
            "title": "Gemini Headline",
            "text": "Gemini body text",
            "source": "BBC",
            "date": "2026-12-19",
            "extraction_success": True,
            "ocr_engine": "gemini:gemini-2.5-flash-lite",
        },
    ) as mock_gemini, patch.object(ocr, "_call_mistral_ocr") as mock_mistral, patch.object(
        ocr, "_call_paddleocr"
    ) as mock_paddle:
        res = ocr.extract_text_from_image(_make_test_image_bytes(), "image/png")

    assert res["extraction_success"] is True
    assert res["ocr_engine"].startswith("gemini:")
    mock_gemini.assert_called_once()
    mock_mistral.assert_not_called()
    mock_paddle.assert_not_called()


def test_gemini_vision_model_fallback_and_json_parse(monkeypatch):
    monkeypatch.delenv("AI_API_KEY", raising=False)
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("MISTRAL_API_KEY", raising=False)

    ocr = ImageOCR()
    mock_client = MagicMock()
    mock_response = MagicMock()
    mock_response.text = """```json
{
  "title": "काठमाडौँमा नयाँ प्रविधि सम्मेलन",
  "text": "आज काठमाडौँमा प्रविधि सम्मेलन सुरु भएको छ।",
  "source": "Kantipur",
  "date": "19 Dec 2026",
  "raw_text": "काठमाडौँमा नयाँ प्रविधि सम्मेलन\\nआज काठमाडौँमा प्रविधि सम्मेलन सुरु भएको छ।"
}
```"""
    mock_client.models.generate_content.side_effect = [
        RuntimeError("429 quota exceeded"),
        mock_response,
    ]
    ocr.gemini_client = mock_client
    ocr.gemini_models = ["gemini-2.5-flash-lite", "gemini-2.5-flash"]
    ocr.gemini_enabled = True
    ocr.enabled = True

    res = ocr.extract_text_from_image(_make_test_image_bytes(), "image/png")

    assert res["extraction_success"] is True
    assert res["ocr_engine"] == "gemini:gemini-2.5-flash"
    assert res["title"] == "काठमाडौँमा नयाँ प्रविधि सम्मेलन"
    assert res["source"] == "Kantipur"
    assert res["date"] == "19 Dec 2026"
    assert mock_client.models.generate_content.call_count == 2


def test_gemini_vision_falls_back_to_mistral_on_failure(monkeypatch):
    monkeypatch.delenv("AI_API_KEY", raising=False)
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("MISTRAL_API_KEY", raising=False)

    ocr = ImageOCR()
    ocr.gemini_enabled = True
    ocr.mistral_enabled = True
    ocr.paddleocr_available = False
    ocr.enabled = True

    with patch.object(
        ocr, "_call_gemini_vision", return_value={"extraction_success": False}
    ), patch.object(
        ocr,
        "_call_mistral_ocr",
        return_value={
            "title": "Mistral Fallback",
            "text": "Fallback body",
            "source": "NOT_FOUND",
            "date": "NOT_FOUND",
            "extraction_success": True,
            "ocr_engine": "mistral",
        },
    ) as mock_mistral:
        res = ocr.extract_text_from_image(_make_test_image_bytes(), "image/png")

    assert res["extraction_success"] is True
    assert res["ocr_engine"] == "mistral"
    mock_mistral.assert_called_once()
