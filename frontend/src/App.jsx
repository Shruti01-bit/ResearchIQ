
import { useState, useRef, useEffect, useCallback } from "react";

import {
  BrainCircuit,
  LayoutDashboard,
  Files,
  MessageSquare,
  Settings,
  Search,
  Plus,
  UploadCloud,
  Globe,
  FileText,
  ChevronDown,
  PanelLeftClose,
  Sparkles,
  ArrowUp,
  Activity,
  Clock3,
  BookOpen,
  LoaderCircle,
  CheckCircle,
  AlertCircle,
  ExternalLink,
  Trash2,
  RefreshCw,
} from "lucide-react";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import {
  uploadPDF,
  scrapeWebsite,
  askQuestion,
  getDocuments,
  deleteDocument,
} from "./services/api";

import "./App.css";

function App() {
  const [activeNav, setActiveNav] = useState("Dashboard");
  const [question, setQuestion] = useState("");

  // Selected document for Research Chat
  const [selectedDocumentId, setSelectedDocumentId] = useState("");

  // PDF upload
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const [uploadError, setUploadError] = useState("");

  // Website scraping
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [scraping, setScraping] = useState(false);
  const [websiteMessage, setWebsiteMessage] = useState("");
  const [websiteError, setWebsiteError] = useState("");

  // AI chat
  const [asking, setAsking] = useState(false);
  const [answer, setAnswer] = useState("");
  const [answerSources, setAnswerSources] = useState([]);
  const [questionError, setQuestionError] = useState("");

  // Persistent conversation history
  const [conversations, setConversations] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("researchiq_chats") || "[]"
      );
    } catch {
      return [];
    }
  });

  const [activeChatId, setActiveChatId] = useState(null);

  // Document library
  const [documents, setDocuments] = useState([]);
  const [totalDocuments, setTotalDocuments] = useState(0);
  const [loadingDocuments, setLoadingDocuments] = useState(false);
  const [documentError, setDocumentError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [librarySearch, setLibrarySearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState("all");

  const fileInputRef = useRef(null);

  const navigation = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "My Documents", icon: Files },
    { name: "Research Chat", icon: MessageSquare },
  ];

  // Save conversations in browser storage
  useEffect(() => {
    try {
      localStorage.setItem(
        "researchiq_chats",
        JSON.stringify(conversations)
      );
    } catch (error) {
      console.error("Unable to save chat history:", error);
    }
  }, [conversations]);

  // Load document library
  const loadDocuments = useCallback(async () => {
    setLoadingDocuments(true);
    setDocumentError("");

    try {
      const result = await getDocuments();

      setDocuments(
        Array.isArray(result.documents) ? result.documents : []
      );

      setTotalDocuments(result.total_documents ?? 0);
    } catch (error) {
      setDocumentError(
        error.message || "Unable to load documents."
      );
    } finally {
      setLoadingDocuments(false);
    }
  }, []);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  // Start a new conversation
  function handleNewChat() {
    setActiveChatId(null);
    setQuestion("");
    setAnswer("");
    setAnswerSources([]);
    setQuestionError("");
    setSelectedDocumentId("");
    setActiveNav("Research Chat");
  }

  // Open an existing conversation
  function handleOpenChat(chat) {
    setActiveChatId(chat.id);
    setActiveNav("Research Chat");
    setQuestion("");
    setQuestionError("");

    const latestMessage =
      chat.messages?.[chat.messages.length - 1];

    setAnswer(latestMessage?.answer || "");
    setAnswerSources(latestMessage?.sources || []);
    setSelectedDocumentId(latestMessage?.documentId || "");
  }

  // PDF upload
  async function handlePDFUpload(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    setUploadMessage("");
    setUploadError("");

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setUploadError("Please select a PDF file.");
      event.target.value = "";
      return;
    }

    setUploading(true);

    try {
      const result = await uploadPDF(file);

      setUploadMessage(
        `${result.filename} uploaded and indexed successfully!`
      );

      await loadDocuments();
    } catch (error) {
      setUploadError(error.message || "PDF upload failed.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  // Website scraping
  async function handleWebsiteSubmit(event) {
    event.preventDefault();

    if (!websiteUrl.trim() || scraping) return;

    setScraping(true);
    setWebsiteMessage("");
    setWebsiteError("");

    try {
      await scrapeWebsite(websiteUrl.trim());

      setWebsiteMessage(
        "Website scraped and indexed successfully!"
      );

      setWebsiteUrl("");
      await loadDocuments();
    } catch (error) {
      setWebsiteError(
        error.message || "Website processing failed."
      );
    } finally {
      setScraping(false);
    }
  }

  // Ask AI and save conversation
  async function handleAskQuestion(event) {
    event.preventDefault();

    if (!question.trim() || asking) return;

    const submittedQuestion = question.trim();
    const documentId = selectedDocumentId || null;

    setAsking(true);
    setAnswer("");
    setAnswerSources([]);
    setQuestionError("");

    try {
      const result = await askQuestion(
        submittedQuestion,
        documentId
      );

      const generatedAnswer =
        result.answer || "No answer was generated.";

      const sources = Array.isArray(result.sources)
        ? result.sources
        : [];

      const chatId =
        activeChatId ||
        (crypto.randomUUID
          ? crypto.randomUUID()
          : `chat-${Date.now()}`);

      const newMessage = {
        question: submittedQuestion,
        answer: generatedAnswer,
        sources,
        documentId,
        timestamp: new Date().toISOString(),
      };

      setConversations((previous) => {
        const existingChat = previous.find(
          (chat) => chat.id === chatId
        );

        if (existingChat) {
          return previous.map((chat) =>
            chat.id === chatId
              ? {
                  ...chat,
                  messages: [
                    ...chat.messages,
                    newMessage,
                  ],
                }
              : chat
          );
        }

        return [
          {
            id: chatId,
            title: submittedQuestion.slice(0, 45),
            createdAt: new Date().toISOString(),
            messages: [newMessage],
          },
          ...previous,
        ];
      });

      setActiveChatId(chatId);
      setAnswer(generatedAnswer);
      setAnswerSources(sources);
      setQuestion("");
    } catch (error) {
      setQuestionError(
        error.message || "Unable to generate an answer."
      );
    } finally {
      setAsking(false);
    }
  }

  // Delete a conversation
  function handleDeleteChat(chatId) {
    const confirmed = window.confirm(
      "Delete this conversation permanently?"
    );

    if (!confirmed) return;

    setConversations((previous) =>
      previous.filter((chat) => chat.id !== chatId)
    );

    if (activeChatId === chatId) {
      handleNewChat();
    }
  }

  // Delete document
  async function handleDeleteDocument(documentId, filename) {
    const confirmed = window.confirm(
      `Delete "${filename}" from your ResearchIQ library?`
    );

    if (!confirmed) return;

    setDeletingId(documentId);
    setDocumentError("");

    try {
      await deleteDocument(documentId);

      if (selectedDocumentId === documentId) {
        setSelectedDocumentId("");
      }

      await loadDocuments();
    } catch (error) {
      setDocumentError(
        error.message || "Unable to delete document."
      );
    } finally {
      setDeletingId(null);
    }
  }

  // Filter documents in library
  const filteredDocuments = documents.filter((doc) => {
    const searchText = librarySearch.toLowerCase();

    const matchesSearch =
      (doc.filename || "").toLowerCase().includes(searchText) ||
      (doc.url || "").toLowerCase().includes(searchText);

    const matchesSource =
      sourceFilter === "all" || doc.source === sourceFilter;

    return matchesSearch && matchesSource;
  });

  const pdfCount = documents.filter(
    (doc) => doc.source === "pdf"
  ).length;

  const websiteCount = documents.filter(
    (doc) => doc.source === "website"
  ).length;

  const selectedDocument = documents.find(
    (doc) => doc.document_id === selectedDocumentId
  );

  const activeConversation = conversations.find(
    (chat) => chat.id === activeChatId
  );

  return (
    <div className="app-container">

      <input
        type="file"
        accept=".pdf,application/pdf"
        ref={fileInputRef}
        onChange={handlePDFUpload}
        hidden
      />

      {/* Sidebar */}
      <aside className="sidebar">

        <div className="brand">
          <div className="brand-icon">
            <BrainCircuit size={23} />
          </div>

          <div>
            <h2>ResearchIQ</h2>
            <span>INTELLIGENCE COPILOT</span>
          </div>

          <PanelLeftClose
            className="collapse-icon"
            size={19}
          />
        </div>

        <button
          className="new-research-btn"
          onClick={handleNewChat}
        >
          <Plus size={17} />
          New Research
        </button>

        <div className="nav-section">
          <p className="section-label">WORKSPACE</p>

          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`nav-item ${
                  activeNav === item.name ? "active" : ""
                }`}
                onClick={() => setActiveNav(item.name)}
              >
                <Icon size={18} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </div>

        {/* Recent conversation history */}
        <div className="chat-history-section">
          <p className="section-label">RECENT RESEARCH</p>

          {conversations.length === 0 ? (
            <p className="no-chat-history">
              No previous conversations
            </p>
          ) : (
            conversations.map((chat) => (
              <div
                className={`history-row ${
                  activeChatId === chat.id ? "active" : ""
                }`}
                key={chat.id}
              >
                <button
                  className="nav-item history-item"
                  onClick={() => handleOpenChat(chat)}
                  title={chat.title}
                >
                  <MessageSquare size={16} />
                  <span>{chat.title}</span>
                </button>

                <button
                  className="delete-chat-btn"
                  onClick={() => handleDeleteChat(chat.id)}
                  title="Delete conversation"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="sidebar-bottom">

          <div className="storage-card">
            <div className="storage-heading">
              <span>Workspace storage</span>
              <span>Local</span>
            </div>

            <div className="storage-bar">
              <div className="storage-progress"></div>
            </div>

            <small>
              Research documents are stored locally
            </small>
          </div>

          <button className="nav-item">
            <Settings size={18} />
            <span>Settings</span>
          </button>

          <div className="profile">
            <div className="avatar">S</div>

            <div>
              <strong>Shruti</strong>
              <small>Personal Workspace</small>
            </div>

            <ChevronDown size={17} />
          </div>

        </div>
      </aside>

      {/* Main content */}
      <main className="main-content">

        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span> {activeNav}
          </div>

          <div className="topbar-right">
            <div className="system-status">
              <span className="status-dot"></span>
              System ready
            </div>

            <button className="icon-btn">
              <Search size={18} />
            </button>

            <div className="top-avatar">S</div>
          </div>
        </header>

        <div className="dashboard-content">

          {/* DOCUMENT LIBRARY PAGE */}
          {activeNav === "My Documents" ? (
            <section className="library-page">

              <div className="library-header">
                <div>
                  <div className="eyebrow">
                    <Files size={14} />
                    YOUR KNOWLEDGE BASE
                  </div>

                  <h1>My Documents</h1>

                  <p>
                    Manage your uploaded PDFs and indexed websites.
                  </p>
                </div>

                <button
                  className="library-upload-btn"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                >
                  {uploading ? (
                    <LoaderCircle
                      size={17}
                      className="spin-icon"
                    />
                  ) : (
                    <UploadCloud size={17} />
                  )}
                  Upload PDF
                </button>
              </div>

              {/* Library statistics */}
              <div className="library-stats">

                <div className="library-stat-card">
                  <div className="stat-icon purple">
                    <Files size={20} />
                  </div>
                  <span>Total records</span>
                  <h2>{totalDocuments}</h2>
                </div>

                <div className="library-stat-card">
                  <div className="stat-icon blue">
                    <FileText size={20} />
                  </div>
                  <span>PDF documents</span>
                  <h2>{pdfCount}</h2>
                </div>

                <div className="library-stat-card">
                  <div className="stat-icon green">
                    <Globe size={20} />
                  </div>
                  <span>Websites</span>
                  <h2>{websiteCount}</h2>
                </div>

              </div>

              {/* Search and filters */}
              <div className="library-toolbar">

                <div className="library-search">
                  <Search size={17} />

                  <input
                    type="text"
                    placeholder="Search documents or websites..."
                    value={librarySearch}
                    onChange={(e) =>
                      setLibrarySearch(e.target.value)
                    }
                  />
                </div>

                <select
                  value={sourceFilter}
                  onChange={(e) =>
                    setSourceFilter(e.target.value)
                  }
                >
                  <option value="all">All sources</option>
                  <option value="pdf">PDF documents</option>
                  <option value="website">Websites</option>
                </select>

                <button
                  className="library-refresh-btn"
                  onClick={loadDocuments}
                  disabled={loadingDocuments}
                  title="Refresh library"
                >
                  <RefreshCw
                    size={17}
                    className={loadingDocuments ? "spin-icon" : ""}
                  />
                </button>

              </div>

              {documentError && (
                <div className="upload-feedback">
                  <AlertCircle size={18} color="#ff8585" />
                  <span>{documentError}</span>
                </div>
              )}

              {uploadMessage && (
                <div className="upload-feedback">
                  <CheckCircle size={18} color="#59d3a0" />
                  <span>{uploadMessage}</span>
                </div>
              )}

              {uploadError && (
                <div className="upload-feedback">
                  <AlertCircle size={18} color="#ff8585" />
                  <span>{uploadError}</span>
                </div>
              )}

              {/* Documents list */}
              <div className="document-list">

                <div className="document-list-heading">
                  <h2>Indexed sources</h2>
                  <span>{filteredDocuments.length} records</span>
                </div>

                {loadingDocuments ? (
                  <div className="library-empty">
                    <LoaderCircle
                      size={28}
                      className="spin-icon"
                    />
                    <p>Loading your research library...</p>
                  </div>
                ) : filteredDocuments.length === 0 ? (
                  <div className="library-empty">
                    <Files size={34} />
                    <h3>No documents found</h3>
                    <p>
                      Upload a PDF or index a website to get started.
                    </p>
                  </div>
                ) : (
                  filteredDocuments.map((doc) => {
                    const isPDF = doc.source === "pdf";
                    const isDeleting =
                      deletingId === doc.document_id;

                    return (
                      <div
                        className="document-row"
                        key={doc.document_id}
                      >

                        <div
                          className={`document-icon ${
                            isPDF ? "pdf-icon" : "website-icon"
                          }`}
                        >
                          {isPDF ? (
                            <FileText size={22} />
                          ) : (
                            <Globe size={22} />
                          )}
                        </div>

                        <div className="document-info">
                          <strong title={doc.filename}>
                            {doc.filename}
                          </strong>

                          <div className="document-meta">
                            <span
                              className={`source-badge ${
                                isPDF ? "pdf-badge" : "website-badge"
                              }`}
                            >
                              {isPDF ? "PDF" : "WEBSITE"}
                            </span>

                            <span>
                              {doc.total_chunks ?? 0} chunks
                            </span>
                          </div>
                        </div>

                        <div className="document-actions">

                          {!isPDF && doc.url && (
                            <a
                              href={doc.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Open website"
                            >
                              <ExternalLink size={17} />
                            </a>
                          )}

                          <button
                            className="delete-document-btn"
                            onClick={() =>
                              handleDeleteDocument(
                                doc.document_id,
                                doc.filename
                              )
                            }
                            disabled={isDeleting}
                            title="Delete indexed document"
                          >
                            {isDeleting ? (
                              <LoaderCircle
                                size={17}
                                className="spin-icon"
                              />
                            ) : (
                              <Trash2 size={17} />
                            )}
                          </button>

                        </div>

                      </div>
                    );
                  })
                )}

              </div>

              <p className="library-note">
                <AlertCircle size={14} />
                Deleting a record removes its indexed content
                from ResearchIQ. It does not delete the original
                PDF from your computer.
              </p>

            </section>
          ) : (

            <>
              {/* Dashboard and Research Chat */}
              <section className="welcome-section">
                <div>
                  <div className="eyebrow">
                    <Sparkles size={14} />
                    YOUR AI RESEARCH WORKSPACE
                  </div>

                  <h1>
                    Research smarter.
                    <br />
                    <span>Discover deeper.</span>
                  </h1>

                  <p>
                    Your personal AI research assistant.
                    Upload documents, explore websites and
                    get answers grounded in your sources.
                  </p>
                </div>

                <div className="welcome-art">
                  <div className="orbit orbit-one"></div>
                  <div className="orbit orbit-two"></div>

                  <div className="brain-circle">
                    <BrainCircuit size={65} />
                  </div>

                  <div className="floating-icon icon-one">
                    <FileText size={20} />
                  </div>

                  <div className="floating-icon icon-two">
                    <Globe size={20} />
                  </div>

                  <div className="floating-icon icon-three">
                    <Sparkles size={20} />
                  </div>
                </div>
              </section>

              <section className="quick-actions">

                <button
                  className="action-card"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                >
                  <div className="action-icon purple">
                    {uploading ? (
                      <LoaderCircle
                        size={22}
                        className="spin-icon"
                      />
                    ) : (
                      <UploadCloud size={22} />
                    )}
                  </div>

                  <div>
                    <h3>
                      {uploading
                        ? "Uploading PDF..."
                        : "Upload documents"}
                    </h3>

                    <p>
                      Add PDF files to your research library.
                    </p>
                  </div>

                  <Plus size={19} className="action-plus" />
                </button>

                <button
                  className="action-card"
                  onClick={() =>
                    document
                      .getElementById("website-url")
                      ?.focus()
                  }
                  disabled={scraping}
                >
                  <div className="action-icon blue">
                    <Globe size={22} />
                  </div>

                  <div>
                    <h3>Explore websites</h3>
                    <p>
                      Extract and index information from URLs.
                    </p>
                  </div>

                  <Plus size={19} className="action-plus" />
                </button>

              </section>

              {(uploading || uploadMessage || uploadError) && (
                <div className="upload-feedback">
                  {uploading && (
                    <>
                      <LoaderCircle
                        size={18}
                        className="spin-icon"
                      />
                      Uploading and indexing your PDF...
                    </>
                  )}

                  {uploadMessage && (
                    <>
                      <CheckCircle
                        size={18}
                        color="#59d3a0"
                      />
                      {uploadMessage}
                    </>
                  )}

                  {uploadError && (
                    <>
                      <AlertCircle
                        size={18}
                        color="#ff8585"
                      />
                      {uploadError}
                    </>
                  )}
                </div>
              )}

              <section className="website-section">
                <h2>Add a website source</h2>

                <p>
                  Enter a public website URL to add it to
                  your research library.
                </p>

                <form onSubmit={handleWebsiteSubmit}>
                  <input
                    id="website-url"
                    type="url"
                    placeholder="https://example.com"
                    value={websiteUrl}
                    onChange={(e) =>
                      setWebsiteUrl(e.target.value)
                    }
                    required
                    disabled={scraping}
                  />

                  <button
                    type="submit"
                    disabled={scraping}
                  >
                    {scraping ? (
                      <>
                        <LoaderCircle
                          size={16}
                          className="spin-icon"
                        />
                        Processing...
                      </>
                    ) : (
                      "Add Website"
                    )}
                  </button>
                </form>

                {websiteMessage && (
                  <div className="upload-feedback">
                    <CheckCircle
                      size={18}
                      color="#59d3a0"
                    />
                    {websiteMessage}
                  </div>
                )}

                {websiteError && (
                  <div className="upload-feedback">
                    <AlertCircle
                      size={18}
                      color="#ff8585"
                    />
                    {websiteError}
                  </div>
                )}
              </section>

              <section className="research-section">

                <div className="section-heading">
                  <div>
                    <h2>Start your research</h2>
                    <p>
                      Ask anything across your indexed sources.
                    </p>
                  </div>

                  <span className="powered-label">
                    <Sparkles size={13} />
                    AI POWERED
                  </span>
                </div>

                {/* Active conversation */}
                {activeConversation && (
                  <div className="active-chat-header">
                    <div>
                      <MessageSquare size={17} />
                      <strong>{activeConversation.title}</strong>
                    </div>

                    <button
                      type="button"
                      className="new-chat-inline-btn"
                      onClick={handleNewChat}
                    >
                      <Plus size={15} />
                      New Chat
                    </button>
                  </div>
                )}

                <form
                  className="research-input"
                  onSubmit={handleAskQuestion}
                >
                  <div className="input-top">
                    <Sparkles size={18} />

                    <input
                      type="text"
                      placeholder="Ask a question about your documents..."
                      value={question}
                      onChange={(e) => {
                        setQuestion(e.target.value);
                        setQuestionError("");
                      }}
                      disabled={asking}
                    />
                  </div>

                  <div className="input-bottom">

                    {/* Document selector */}
                    <select
                      className="attach-btn document-selector"
                      value={selectedDocumentId}
                      onChange={(e) => {
                        setSelectedDocumentId(e.target.value);
                        setAnswer("");
                        setAnswerSources([]);
                        setQuestionError("");
                      }}
                      disabled={asking || loadingDocuments}
                      aria-label="Select research source"
                    >
                      <option value="">All Documents</option>

                      {documents.map((doc) => (
                        <option
                          key={doc.document_id}
                          value={doc.document_id}
                        >
                          {doc.filename} ({doc.source})
                        </option>
                      ))}
                    </select>

                    <button
                      type="submit"
                      className="send-btn"
                      disabled={!question.trim() || asking}
                      title="Ask ResearchIQ"
                    >
                      {asking ? (
                        <LoaderCircle
                          size={19}
                          className="spin-icon"
                        />
                      ) : (
                        <ArrowUp size={19} />
                      )}
                    </button>
                  </div>
                </form>

                {selectedDocument && (
                  <p className="selected-document-note">
                    Searching in: <strong>{selectedDocument.filename}</strong>
                  </p>
                )}

                {asking && (
                  <div className="answer-card">
                    <div className="answer-heading">
                      <BrainCircuit size={20} />
                      <strong>ResearchIQ is thinking...</strong>
                    </div>
                    <p>
                      Searching your selected source and generating an answer.
                    </p>
                  </div>
                )}

                {questionError && (
                  <div className="answer-card answer-error">
                    <div className="answer-heading">
                      <AlertCircle size={20} />
                      <strong>Unable to generate answer</strong>
                    </div>
                    <p>{questionError}</p>
                  </div>
                )}

                {/* Conversation messages */}
                {activeConversation?.messages?.map(
                  (message, index) => (
                    <div
                      className="conversation-message"
                      key={`${activeChatId}-${index}`}
                    >
                      <div className="user-question">
                        <strong>You</strong>
                        <p>{message.question}</p>
                      </div>

                      <div className="answer-card">

                        <div className="answer-heading">
                          <BrainCircuit size={21} />
                          <strong>ResearchIQ Answer</strong>
                        </div>

                        <div className="answer-content">
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                          >
                            {message.answer}
                          </ReactMarkdown>
                        </div>

                        {message.sources?.length > 0 && (
                          <div className="answer-sources">
                            <h4>
                              <BookOpen size={16} />
                              Retrieved Sources ({message.sources.length})
                            </h4>

                            {message.sources.map(
                              (source, sourceIndex) => {
                                const sourceName =
                                  source.filename ||
                                  source.url ||
                                  `Source ${sourceIndex + 1}`;

                                const sourceUrl =
                                  typeof source.url === "string" &&
                                  source.url.startsWith("http")
                                    ? source.url
                                    : null;

                                return (
                                  <div
                                    className="source-item"
                                    key={`${message.timestamp}-${sourceIndex}`}
                                  >
                                    <div className="source-number">
                                      {source.source_number ||
                                        sourceIndex + 1}
                                    </div>

                                    <div className="source-details">
                                      <strong>{sourceName}</strong>

                                      <small>
                                        {source.source || "Document"}
                                        {source.chunk_id != null &&
                                          ` · Chunk ${source.chunk_id}`}
                                      </small>

                                      {source.content && (
                                        <details className="source-content-details">
                                          <summary>
                                            View source content
                                          </summary>

                                          <p>{source.content}</p>
                                        </details>
                                      )}
                                    </div>

                                    {sourceUrl && (
                                      <a
                                        href={sourceUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        title="Open original website"
                                      >
                                        <ExternalLink size={16} />
                                      </a>
                                    )}
                                  </div>
                                );
                              }
                            )}
                          </div>
                        )}

                      </div>
                    </div>
                  )
                )}

              </section>

              <section className="stats-section">
                <div className="section-heading">
                  <div>
                    <h2>Workspace overview</h2>
                    <p>Your research activity at a glance.</p>
                  </div>

                  <button
                    className="view-all"
                    onClick={() => setActiveNav("My Documents")}
                  >
                    View documents
                  </button>
                </div>

                <div className="stats-grid">

                  <div className="stat-card">
                    <div className="stat-icon purple">
                      <Files size={19} />
                    </div>
                    <span>Total documents</span>
                    <h3>{totalDocuments}</h3>
                    <small>Indexed records</small>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon blue">
                      <Globe size={19} />
                    </div>
                    <span>Websites indexed</span>
                    <h3>{websiteCount}</h3>
                    <small>Website records</small>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon green">
                      <MessageSquare size={19} />
                    </div>
                    <span>Research queries</span>
                    <h3>
                      {conversations.reduce(
                        (total, chat) =>
                          total + (chat.messages?.length || 0),
                        0
                      )}
                    </h3>
                    <small>Saved research queries</small>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon orange">
                      <Activity size={19} />
                    </div>
                    <span>System status</span>
                    <h3 className="ready-text">Ready</h3>
                    <small>Ingestion and RAG APIs connected</small>
                  </div>

                </div>
              </section>

              <section className="recent-section">
                <div className="section-heading">
                  <div>
                    <h2>Get started</h2>
                    <p>Build your research workspace.</p>
                  </div>
                </div>

                <div className="empty-state">
                  <div className="empty-icon">
                    <BookOpen size={27} />
                  </div>

                  <h3>
                    Your research journey starts here
                  </h3>

                  <p>
                    Upload a PDF or add a website to create
                    your searchable knowledge base.
                  </p>

                  <div className="empty-hints">
                    <span>
                      <FileText size={14} />
                      PDF documents
                    </span>
                    <span>
                      <Globe size={14} />
                      Website sources
                    </span>
                    <span>
                      <Clock3 size={14} />
                      Source-grounded answers
                    </span>
                  </div>
                </div>
              </section>
            </>
          )}

          <footer>
            <span>ResearchIQ © 2026</span>
            <span>Developer is Shruti srivastva</span>
            <span>AI Research & Intelligence Copilot</span>
          </footer>

        </div>
      </main>
    </div>
  );
}

export default App;
