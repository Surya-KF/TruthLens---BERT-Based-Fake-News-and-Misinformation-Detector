import os
import io
import json
import re
import base64
import importlib.util
import threading
import requests
from dotenv import load_dotenv
from typing import Optional, Dict, List, Tuple

try:
    from google import genai
    from google.genai import types as genai_types
except Exception:
    genai = None
    genai_types = None

try:
    # mistralai>=1.x
    from mistralai import Mistral
except Exception:
    try:
        # mistralai<1.x
        from mistralai.client import MistralClient as Mistral
    except Exception:
        Mistral = None

load_dotenv()

_GEMINI_VISION_MODELS = [
    "gemini-2.5-flash-lite",
    "gemini-2.5-flash",
    "gemini-2.0-flash",
]

_GEMINI_OCR_PROMPT = """Extract all readable text from this news or social media image (in any language, preserving the original script such as English, Nepali, Hindi, etc.).

Return ONLY a valid JSON object with these exact keys:
{
  "title": "Main headline or first prominent statement, or NOT_FOUND",
  "text": "Full body/article/post text excluding the headline if separate, or the main text if single block, or NOT_FOUND",
  "source": "News outlet, publication, or account name if visible, or NOT_FOUND",
  "date": "Publication date if visible, or NOT_FOUND",
  "raw_text": "All visible text transcribed verbatim"
}

If there is no readable text in the image, set all fields to "NOT_FOUND"."""


class ImageOCR:
    """
    Extract text from news images using Gemini Vision (primary),
    with Mistral OCR and PaddleOCR fallbacks.
    Supports English as well as Nepali and Indian regional languages.
    """

    def __init__(self):
        self.api_key = os.getenv('MISTRAL_API_KEY')
        self.gemini_api_key = os.getenv('AI_API_KEY') or os.getenv('GEMINI_API_KEY')
        self.enabled = False
        self.gemini_enabled = False
        self.gemini_client = None
        custom_gemini_model = os.getenv('GEMINI_VISION_MODEL')
        self.gemini_models: List[str] = (
            [custom_gemini_model] + [m for m in _GEMINI_VISION_MODELS if m != custom_gemini_model]
            if custom_gemini_model
            else list(_GEMINI_VISION_MODELS)
        )
        self.mistral_enabled = False
        self.client = None
        self.use_http_fallback = False
        self.model = "mistral-ocr-latest"  # Mistral's OCR model

        self.paddleocr_available = importlib.util.find_spec("paddleocr") is not None
        raw_langs = os.getenv("PADDLEOCR_LANGS", "ne,en")
        self.paddle_langs: List[str] = [
            lang.strip() for lang in raw_langs.split(",") if lang.strip()
        ] or ["en"]
        self._paddle_readers: Dict[str, object] = {}
        self._paddle_lock = threading.Lock()

        if (
            genai is not None
            and genai_types is not None
            and self.gemini_api_key
            and self.gemini_api_key not in ('your_api_key_here', 'your_gemini_api_key_here')
            and len(self.gemini_api_key) > 10
        ):
            try:
                self.gemini_client = genai.Client(api_key=self.gemini_api_key)
                self.gemini_enabled = True
                self.enabled = True
                print(f"✓ Image OCR (Gemini Vision) initialized — primary model: {self.gemini_models[0]}")
            except Exception as e:
                print(f"⚠ Failed to initialize Gemini Vision OCR: {e}")
        else:
            print("⚠ AI_API_KEY/GEMINI_API_KEY not configured, Gemini Vision OCR disabled")

        if self.api_key and self.api_key != 'your_api_key_here' and len(self.api_key) > 10:
            if Mistral is not None:
                try:
                    self.client = Mistral(api_key=self.api_key)
                    self.mistral_enabled = True
                    self.enabled = True
                    print("✓ Image OCR (Mistral OCR SDK) initialized successfully")
                except Exception as e:
                    print(f"⚠ Failed to initialize Mistral OCR SDK: {e}")

            if not self.mistral_enabled:
                # SDK import/init can fail in some cloud images; use direct HTTP API fallback.
                self.use_http_fallback = True
                self.mistral_enabled = True
                self.enabled = True
                print("⚠ Mistral SDK unavailable, using direct HTTP OCR fallback")
        else:
            print("⚠ MISTRAL_API_KEY not configured, Mistral OCR disabled")

        if self.paddleocr_available:
            self.enabled = True
            print(f"✓ PaddleOCR fallback available (langs={','.join(self.paddle_langs)}, lazy-loaded on demand)")
        elif not self.enabled:
            print("⚠ Neither Gemini Vision, Mistral OCR, nor PaddleOCR is available, image OCR disabled")

    def extract_text_from_image(self, image_data: bytes, mime_type: str = "image/jpeg") -> Optional[Dict]:
        """
        Extract news title and text from an image using Mistral OCR, falling back to PaddleOCR.

        Args:
            image_data: Raw image bytes
            mime_type: Image MIME type (image/jpeg, image/png, etc.)

        Returns:
            Dict with extracted title, text, and metadata
        """
        if not self.enabled:
            return None

        try:
            base64_image = base64.b64encode(image_data).decode('utf-8')
            return self._extract_with_fallback(base64_image, mime_type, raw_bytes=image_data)
        except Exception as e:
            print(f"Image OCR error: {e}")
            return {
                "title": "NOT_FOUND",
                "text": "NOT_FOUND",
                "source": "NOT_FOUND",
                "date": "NOT_FOUND",
                "error": str(e),
                "extraction_success": False
            }

    def _extract_with_fallback(
        self,
        base64_image: str,
        mime_type: str,
        raw_bytes: Optional[bytes] = None,
    ) -> Dict:
        """Try Gemini Vision first, then Mistral OCR, then PaddleOCR."""
        image_bytes = raw_bytes if raw_bytes is not None else base64.b64decode(base64_image)

        gemini_result = None
        if self.gemini_enabled:
            gemini_result = self._call_gemini_vision(image_bytes, mime_type)
            if gemini_result.get("extraction_success"):
                return gemini_result

        mistral_result = None
        if self.mistral_enabled:
            if self.gemini_enabled:
                print("⚠ Gemini Vision OCR failed or returned no text, falling back to Mistral OCR")
            mistral_result = self._call_mistral_ocr(base64_image, mime_type)
            if mistral_result.get("extraction_success"):
                return mistral_result

        if self.paddleocr_available:
            if self.gemini_enabled or self.mistral_enabled:
                print("⚠ Cloud OCR failed or returned no text, falling back to PaddleOCR")
            paddle_result = self._call_paddleocr(image_bytes)
            if paddle_result.get("extraction_success") or (not gemini_result and not mistral_result):
                return paddle_result

        return gemini_result or mistral_result or {
            "title": "NOT_FOUND",
            "text": "NOT_FOUND",
            "source": "NOT_FOUND",
            "date": "NOT_FOUND",
            "extraction_success": False
        }

    def _call_gemini_vision(self, image_data: bytes, mime_type: str) -> Dict:
        """Extract text from image bytes using Gemini Vision multimodal models."""
        if not self.gemini_client or genai_types is None:
            return {
                "title": "NOT_FOUND",
                "text": "NOT_FOUND",
                "source": "NOT_FOUND",
                "date": "NOT_FOUND",
                "extraction_success": False,
            }

        last_error = None
        image_part = genai_types.Part.from_bytes(data=image_data, mime_type=mime_type)

        for model_id in self.gemini_models:
            try:
                response = self.gemini_client.models.generate_content(
                    model=model_id,
                    contents=[_GEMINI_OCR_PROMPT, image_part],
                )
                raw_response = (getattr(response, "text", None) or "").strip()
                if not raw_response:
                    continue

                parsed = self._parse_gemini_ocr_response(raw_response)
                if parsed.get("extraction_success"):
                    parsed["ocr_engine"] = f"gemini:{model_id}"
                    return parsed
                last_error = "No readable text found in image"
            except Exception as e:
                last_error = str(e)
                print(f"⚠ Gemini Vision OCR error ({model_id}): {e}")

        return {
            "title": "NOT_FOUND",
            "text": "NOT_FOUND",
            "source": "NOT_FOUND",
            "date": "NOT_FOUND",
            "error": last_error or "Gemini Vision OCR failed",
            "extraction_success": False,
        }

    def _parse_gemini_ocr_response(self, raw_response: str) -> Dict:
        """Parse JSON output from Gemini Vision OCR, falling back to plain-text parsing."""
        cleaned = raw_response.strip()
        fenced = re.match(r"^```(?:json)?\s*(.*?)\s*```$", cleaned, re.DOTALL | re.IGNORECASE)
        if fenced:
            cleaned = fenced.group(1).strip()

        try:
            data = json.loads(cleaned)
            if isinstance(data, dict):
                title = str(data.get("title") or "NOT_FOUND").strip() or "NOT_FOUND"
                text = str(data.get("text") or "NOT_FOUND").strip() or "NOT_FOUND"
                source = str(data.get("source") or "NOT_FOUND").strip() or "NOT_FOUND"
                date = str(data.get("date") or "NOT_FOUND").strip() or "NOT_FOUND"
                raw_text = str(data.get("raw_text") or "").strip()

                if title == "NOT_FOUND" and text == "NOT_FOUND" and not raw_text:
                    return {
                        "title": "NOT_FOUND",
                        "text": "NOT_FOUND",
                        "source": "NOT_FOUND",
                        "date": "NOT_FOUND",
                        "extraction_success": False,
                    }

                if title == "NOT_FOUND" and text != "NOT_FOUND":
                    title = text[:300]
                if text == "NOT_FOUND" and title != "NOT_FOUND":
                    text = title
                if not raw_text or raw_text == "NOT_FOUND":
                    raw_text = f"{title}\n{text}".strip()

                return {
                    "title": title[:300],
                    "text": text[:2000],
                    "source": source[:100],
                    "date": date[:100],
                    "raw_text": raw_text[:3000],
                    "extraction_success": True,
                }
        except (json.JSONDecodeError, TypeError, ValueError):
            pass

        return self._parse_extracted_text(cleaned)

    def _get_paddleocr_reader(self, lang: str):
        """Lazily initialize and cache a PaddleOCR reader for a given language."""
        if lang not in self._paddle_readers:
            with self._paddle_lock:
                if lang not in self._paddle_readers:
                    import inspect
                    from paddleocr import PaddleOCR

                    print(f"⏳ Loading PaddleOCR reader (lang={lang})...")
                    params = inspect.signature(PaddleOCR.__init__).parameters
                    if "use_textline_orientation" in params:
                        reader = PaddleOCR(
                            use_textline_orientation=True,
                            lang=lang,
                            enable_mkldnn=False,
                        )
                    else:
                        try:
                            reader = PaddleOCR(
                                use_angle_cls=True,
                                lang=lang,
                                show_log=False,
                                enable_mkldnn=False,
                            )
                        except (TypeError, ValueError):
                            reader = PaddleOCR(lang=lang)
                    self._paddle_readers[lang] = reader
                    print(f"✓ PaddleOCR reader loaded successfully (lang={lang})")
        return self._paddle_readers[lang]

    @staticmethod
    def _extract_paddle_lines(raw_result) -> List[Tuple[str, float]]:
        """Normalize PaddleOCR 2.x and 3.x outputs into (text, confidence) pairs."""
        lines: List[Tuple[str, float]] = []
        if not raw_result:
            return lines

        for page in raw_result:
            if not page:
                continue
            # PaddleOCR 3.x dict-like / object result with rec_texts & rec_scores
            if isinstance(page, dict) or hasattr(page, "get"):
                rec_texts = page.get("rec_texts") or []
                rec_scores = page.get("rec_scores") or []
                for idx, txt in enumerate(rec_texts):
                    cleaned = str(txt).strip()
                    if cleaned:
                        score = float(rec_scores[idx]) if idx < len(rec_scores) else 0.0
                        lines.append((cleaned, score))
                continue

            # PaddleOCR 2.x list of [box, (text, confidence)]
            if isinstance(page, (list, tuple)):
                for item in page:
                    if not isinstance(item, (list, tuple)) or len(item) < 2:
                        continue
                    text_info = item[1]
                    if isinstance(text_info, (list, tuple)) and len(text_info) >= 1:
                        cleaned = str(text_info[0]).strip()
                        score = float(text_info[1]) if len(text_info) > 1 else 0.0
                        if cleaned:
                            lines.append((cleaned, score))
        return lines

    def _call_paddleocr(self, image_data: bytes) -> Dict:
        """Extract text from image bytes using PaddleOCR across configured languages."""
        try:
            import numpy as np
            from PIL import Image

            image = Image.open(io.BytesIO(image_data)).convert("RGB")
            image_np = np.array(image)

            best_text = ""
            best_lang = self.paddle_langs[0]
            best_score = -1.0

            for lang in self.paddle_langs:
                try:
                    reader = self._get_paddleocr_reader(lang)
                    if hasattr(reader, "predict"):
                        raw_result = reader.predict(image_np)
                    else:
                        try:
                            raw_result = reader.ocr(image_np, cls=True)
                        except (TypeError, ValueError):
                            raw_result = reader.ocr(image_np)

                    lines = self._extract_paddle_lines(raw_result)
                    if not lines:
                        continue

                    avg_conf = sum(score for _, score in lines) / len(lines)
                    joined = "\n".join(text for text, _ in lines).strip()
                    # Prefer higher confidence while rewarding meaningful extracted text
                    ranking_score = avg_conf * min(len(joined), 200)
                    if ranking_score > best_score and joined:
                        best_score = ranking_score
                        best_text = joined
                        best_lang = lang
                except Exception as lang_err:
                    print(f"⚠ PaddleOCR error for lang={lang}: {lang_err}")

            if not best_text:
                return {
                    "title": "NOT_FOUND",
                    "text": "NOT_FOUND",
                    "source": "NOT_FOUND",
                    "date": "NOT_FOUND",
                    "extraction_success": False
                }

            result = self._parse_extracted_text(best_text)
            result["ocr_engine"] = f"paddleocr:{best_lang}"
            return result
        except Exception as e:
            print(f"PaddleOCR error: {e}")
            return {
                "title": "NOT_FOUND",
                "text": "NOT_FOUND",
                "source": "NOT_FOUND",
                "date": "NOT_FOUND",
                "error": str(e),
                "extraction_success": False
            }
    
    def _call_mistral_ocr(self, base64_image: str, mime_type: str) -> Dict:
        """Call Mistral OCR API for text extraction."""
        
        try:
            # Use Mistral OCR API with base64 image
            image_data_url = f"data:{mime_type};base64,{base64_image}"
            if self.client and not self.use_http_fallback:
                ocr_response = self.client.ocr.process(
                    model=self.model,
                    document={
                        "type": "image_url",
                        "image_url": image_data_url
                    }
                )
            else:
                ocr_response = self._call_mistral_ocr_http(image_data_url)

            extracted_text = self._extract_text_from_ocr_response(ocr_response)
            
            extracted_text = extracted_text.strip()
            
            if not extracted_text:
                return {
                    "title": "NOT_FOUND",
                    "text": "NOT_FOUND",
                    "source": "NOT_FOUND",
                    "date": "NOT_FOUND",
                    "extraction_success": False
                }
            
            # Parse the extracted text to find title and content
            result = self._parse_extracted_text(extracted_text)
            result["ocr_engine"] = "mistral"
            return result
            
        except Exception as e:
            print(f"Mistral OCR API error: {e}")
            return {
                "title": "NOT_FOUND",
                "text": "NOT_FOUND",
                "source": "NOT_FOUND",
                "date": "NOT_FOUND",
                "error": str(e),
                "extraction_success": False
            }

    def _call_mistral_ocr_http(self, image_data_url: str) -> Dict:
        """Fallback to Mistral OCR REST API if SDK is unavailable."""
        if not self.api_key:
            raise RuntimeError("MISTRAL_API_KEY is missing")

        response = requests.post(
            "https://api.mistral.ai/v1/ocr",
            headers={
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json",
            },
            json={
                "model": self.model,
                "document": {
                    "type": "image_url",
                    "image_url": image_data_url,
                },
            },
            timeout=60,
        )
        response.raise_for_status()
        return response.json()

    def _extract_text_from_ocr_response(self, ocr_response) -> str:
        """Extract page text from both SDK objects and HTTP JSON responses."""
        extracted_text = ""

        if isinstance(ocr_response, dict):
            pages = ocr_response.get("pages", [])
            for page in pages:
                markdown = page.get("markdown") if isinstance(page, dict) else None
                text = page.get("text") if isinstance(page, dict) else None
                if markdown:
                    extracted_text += markdown + "\n"
                elif text:
                    extracted_text += text + "\n"
            return extracted_text.strip()

        if ocr_response and hasattr(ocr_response, 'pages'):
            for page in ocr_response.pages:
                if hasattr(page, 'markdown') and page.markdown:
                    extracted_text += page.markdown + "\n"
                elif hasattr(page, 'text') and page.text:
                    extracted_text += page.text + "\n"

        return extracted_text.strip()
    
    def _parse_extracted_text(self, text: str) -> Dict:
        """Parse OCR extracted text to identify title, content, source, and date."""
        
        lines = [line.strip() for line in text.split('\n') if line.strip()]
        
        if not lines:
            return {
                "title": "NOT_FOUND",
                "text": "NOT_FOUND",
                "source": "NOT_FOUND",
                "date": "NOT_FOUND",
                "extraction_success": False
            }
        
        # Heuristic: First substantial line is likely the title
        title = "NOT_FOUND"
        text_content = "NOT_FOUND"
        source = "NOT_FOUND"
        date = "NOT_FOUND"
        
        # Find title (first line with significant content)
        for i, line in enumerate(lines):
            # Skip very short lines or common UI elements
            if len(line) > 15 and not any(x in line.lower() for x in ['follow', 'share', 'comment', 'like', 'reply', 'retweet']):
                title = line[:300]  # Limit title length
                # Rest is the text content
                remaining_lines = lines[i+1:] if i+1 < len(lines) else []
                if remaining_lines:
                    text_content = ' '.join(remaining_lines)[:2000]  # Limit text length
                break
        
        # If no title found, use first line
        if title == "NOT_FOUND" and lines:
            title = lines[0][:300]
            if len(lines) > 1:
                text_content = ' '.join(lines[1:])[:2000]
        
        # Try to detect source (common news sources)
        source_keywords = ['reuters', 'bbc', 'cnn', 'fox', 'nbc', 'abc', 'times', 'post', 'guardian', 'india today', 'ndtv', 'hindu', 'express', 'twitter', 'x.com', 'facebook', 'instagram']
        for line in lines:
            line_lower = line.lower()
            for keyword in source_keywords:
                if keyword in line_lower:
                    source = line[:100]
                    break
            if source != "NOT_FOUND":
                break
        
        # Try to detect date patterns
        import re
        date_patterns = [
            r'\d{1,2}[/-]\d{1,2}[/-]\d{2,4}',  # DD/MM/YYYY or similar
            r'\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}',  # 26 Feb 2026
            r'(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4}',  # Feb 26, 2026
        ]
        
        for pattern in date_patterns:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                date = match.group()
                break
        
        return {
            "title": title,
            "text": text_content if text_content != "NOT_FOUND" else title,
            "source": source,
            "date": date,
            "raw_text": text[:3000],
            "extraction_success": True
        }
    
    def extract_from_base64(self, base64_string: str, mime_type: str = "image/jpeg") -> Optional[Dict]:
        """
        Extract text from a base64-encoded image.
        
        Args:
            base64_string: Base64 encoded image string
            mime_type: Image MIME type
            
        Returns:
            Dict with extracted text
        """
        if not self.enabled:
            return None
            
        try:
            # Remove data URL prefix if present
            if ',' in base64_string:
                base64_string = base64_string.split(',', 1)[1]

            return self._extract_with_fallback(base64_string, mime_type)
        except Exception as e:
            print(f"Image OCR error: {e}")
            return {
                "title": "NOT_FOUND",
                "text": "NOT_FOUND",
                "source": "NOT_FOUND",
                "date": "NOT_FOUND",
                "error": str(e),
                "extraction_success": False
            }


# Global instance
image_ocr = ImageOCR()
