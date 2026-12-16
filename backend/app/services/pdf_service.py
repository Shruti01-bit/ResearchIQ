
import pymupdf #fitz is a library for working with PDF files in Python. It allows you to extract text, images, and other content from PDF documents.    


def extract_text_from_pdf(file_path: str):
    """
    Extract text from a PDF document.
    """

    document = pymupdf.open(file_path)#opens the pdf

    extracted_text = ""

    for page_number, page in enumerate(document, start=1):#iterates through each page of the PDF document, starting from page 1
        page_text = page.get_text()#extract text from each page using the get_text() method of the page object

        extracted_text += f"\n--- Page {page_number} ---\n"
        extracted_text += page_text

    document.close()

    return extracted_text
