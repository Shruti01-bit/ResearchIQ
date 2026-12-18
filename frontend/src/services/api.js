
const API_BASE_URL = "https://researchiq-8pmu.onrender.com";

// Upload a PDF document
export async function uploadPDF(file) {
  const formData = new FormData();

  formData.append("file", file);

  const response = await fetch(
    `${API_BASE_URL}/api/documents/upload-pdf`,
    {
      method: "POST",
      body: formData,
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.detail || "PDF upload failed"
    );
  }

  return data;
}

// Fetch all indexed documents
export async function getDocuments() {
  const response = await fetch(
    `${API_BASE_URL}/api/documents/list`
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.detail || "Unable to fetch documents"
    );
  }

  return data;
}

// Scrape and index a website
export async function scrapeWebsite(url) {
  const response = await fetch(
    `${API_BASE_URL}/api/websites/scrape`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ url }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || "Website processing failed");
  }

  return data;
}

// Ask a question using the indexed knowledge base
export async function askQuestion(question, documentId = null) {
  const response = await fetch(
    `${API_BASE_URL}/api/documents/ask`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        question,
        document_id: documentId,
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || "Unable to generate an answer");
  }

  return data;
}


// Delete an indexed document
export async function deleteDocument(documentId) {
  const response = await fetch(
    `${API_BASE_URL}/api/documents/${documentId}`,
    {
      method: "DELETE",
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || "Unable to delete document");
  }

  return data;
}
