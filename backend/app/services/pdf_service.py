
import fitz


def extract_text_from_pdf(file_path: str):
    """
    Extract text from a PDF document.
    """

    document = fitz.open(file_path)

    extracted_text = ""

    for page_number, page in enumerate(document, start=1):
        page_text = page.get_text()

        extracted_text += f"\n--- Page {page_number} ---\n"
        extracted_text += page_text

    document.close()

    return extracted_text
