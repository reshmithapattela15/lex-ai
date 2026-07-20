"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import {
  MessageSquare,
  Send,
  Sparkles,
  Loader2,
  FileText,
  Plus,
  Trash2,
  Bot,
  User as UserIcon,
  Mic,
  MicOff,
  Volume2,
  ThumbsUp,
  ThumbsDown,
  RefreshCw,
  Clock,
} from "lucide-react";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAppStore } from "@/lib/store";
import { toast } from "sonner";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp?: Date;
}

interface Chat {
  id: string;
  title: string;
  documentId: string | null;
}

const suggestedQuestions = [
  "What are the payment terms?",
  "When can this contract be terminated?",
  "Who owns intellectual property?",
  "What penalties are mentioned?",
];

export function ChatView() {
  const { selectedDocumentId } = useAppStore();
  const [documents, setDocuments] = useState<any[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChat, setActiveChat] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<string>("");
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [feedbackMap, setFeedbackMap] = useState<Record<string, "up" | "down" | undefined>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    loadDocuments();
    loadChats();
  }, []);

  useEffect(() => {
    if (selectedDocumentId) {
      setSelectedDoc(selectedDocumentId);
    }
  }, [selectedDocumentId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const loadDocuments = async () => {
    try {
      const res = await fetch("/api/documents/list");
      const data = await res.json();
      setDocuments(data.documents || []);
    } catch {}
  };

  const loadChats = async () => {
    try {
      const res = await fetch("/api/chat");
      const data = await res.json();
      setChats(data.chats || []);
    } catch {}
  };

  const startNewChat = () => {
    setActiveChat(null);
    setMessages([]);
  };

  const loadChat = async (chatId: string) => {
    try {
      const res = await fetch(`/api/chat?chatId=${chatId}`);
      const data = await res.json();
      if (data.chat) {
        setActiveChat(chatId);
        setMessages(
          data.chat.messages.map((m: any) => ({
            id: m.id,
            role: m.role,
            content: m.content,
            timestamp: m.createdAt ? new Date(m.createdAt) : undefined,
          }))
        );
      }
    } catch {
      toast.error("Failed to load chat");
    }
  };

  const sendMessage = async (text?: string) => {
    const messageText = text || input.trim();
    if (!messageText || loading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: messageText,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: messageText,
          documentId: selectedDoc && selectedDoc !== "none" ? selectedDoc : undefined,
          chatId: activeChat || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      const assistantMsg: Message = {
        id: Date.now().toString() + "a",
        role: "assistant",
        content: data.response,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, assistantMsg]);

      if (!activeChat) {
        setActiveChat(data.chatId);
        loadChats();
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to send message");
      setMessages((prev) => prev.filter((m) => m.id !== userMsg.id));
    } finally {
      setLoading(false);
    }
  };

  const regenerateResponse = async () => {
    // Find the last user message
    const lastUserMsg = [...messages].reverse().find((m) => m.role === "user");
    if (!lastUserMsg) return;

    // Remove last assistant message
    setMessages((prev) => {
      const lastAssistantIdx = [...prev].reverse().findIndex((m) => m.role === "assistant");
      if (lastAssistantIdx >= 0) {
        return prev.slice(0, prev.length - lastAssistantIdx - 1);
      }
      return prev;
    });

    // Re-send the last user message
    setTimeout(() => sendMessage(lastUserMsg.content), 100);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        stream.getTracks().forEach((track) => track.stop());
        await transcribeAudio(audioBlob);
      };

      mediaRecorder.start();
      setRecording(true);
      toast.info("Recording... Click again to stop");
    } catch (error) {
      toast.error("Microphone access denied");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  const transcribeAudio = async (audioBlob: Blob) => {
    setTranscribing(true);
    try {
      const formData = new FormData();
      formData.append("audio", audioBlob, "recording.webm");

      const res = await fetch("/api/asr", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      if (data.text) {
        setInput(data.text);
        toast.success("Transcribed! Review and send.");
      } else {
        toast.error("No speech detected");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Transcription failed");
    } finally {
      setTranscribing(false);
    }
  };

  const speakText = (text: string, messageId: string) => {
    if (speakingId === messageId) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);
    setSpeakingId(messageId);
    window.speechSynthesis.speak(utterance);
  };

  const formatTimestamp = (date?: Date) => {
    if (!date) return "";
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-4 max-w-7xl mx-auto">
      {/* Chat sidebar */}
      <Card className="hidden lg:flex w-64 flex-col shrink-0 glass-card">
        <CardContent className="p-3 flex-1 flex flex-col">
          <Button
            onClick={startNewChat}
            className="w-full mb-3 gradient-bg text-white"
            size="sm"
          >
            <Plus className="h-4 w-4 mr-2" />
            New Chat
          </Button>
          <div className="flex-1 overflow-y-auto scrollbar-thin space-y-1">
            {chats.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4">
                No chats yet
              </p>
            ) : (
              chats.map((chat) => (
                <button
                  key={chat.id}
                  onClick={() => loadChat(chat.id)}
                  className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm text-left transition-all card-hover ${
                    activeChat === chat.id
                      ? "bg-accent text-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-accent/50"
                  }`}
                >
                  <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate flex-1">{chat.title}</span>
                </button>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Main chat area */}
      <Card className="flex-1 flex flex-col min-h-0 glass-card">
        {/* Chat header */}
        <div className="flex items-center justify-between p-4 border-b border-border/40">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg gradient-bg shrink-0 animate-pulse-glow">
              <Bot className="h-4 w-4 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">AI Legal Chat</p>
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <span className="dot-pulse" style={{ width: 6, height: 6 }} />
                Ask questions about your documents
              </p>
            </div>
          </div>
          <Select value={selectedDoc} onValueChange={setSelectedDoc}>
            <SelectTrigger className="w-40 sm:w-56">
              <FileText className="h-3.5 w-3.5 mr-2 shrink-0" />
              <SelectValue placeholder="No document" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No document</SelectItem>
              {documents.map((doc) => (
                <SelectItem key={doc.id} value={doc.id}>
                  {doc.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 p-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 animate-scale-in">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl gradient-bg shadow-lg mb-4 animate-pulse-glow">
                <Sparkles className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-lg font-semibold mb-2 gradient-text">
                Chat with your documents
              </h3>
              <p className="text-sm text-muted-foreground mb-6 max-w-md">
                Ask questions about your contracts and get AI-powered answers
                grounded in your uploaded documents.
              </p>
              <div className="grid sm:grid-cols-2 gap-3 max-w-md w-full">
                {suggestedQuestions.map((q, i) => (
                  <motion.div
                    key={q}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.08 }}
                  >
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => sendMessage(q)}
                      className="justify-start text-left h-auto py-2.5 w-full card-hover hover:border-primary/40 group"
                    >
                      <span className="text-muted-foreground group-hover:text-primary transition-colors">{q}</span>
                    </Button>
                  </motion.div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4 max-w-3xl mx-auto">
              <AnimatePresence>
                {messages.map((msg) => (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
                  >
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-lg shrink-0 ${
                        msg.role === "user"
                          ? "bg-secondary"
                          : "gradient-bg"
                      }`}
                    >
                      {msg.role === "user" ? (
                        <UserIcon className="h-4 w-4 text-primary" />
                      ) : (
                        <Bot className="h-4 w-4 text-white" />
                      )}
                    </div>
                    <div
                      className={`flex-1 max-w-[80%] rounded-2xl p-3 ${
                        msg.role === "user"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted/80 backdrop-blur-sm border border-border/40"
                      }`}
                    >
                      {msg.role === "assistant" ? (
                        <div className="w-full">
                          <div className="prose prose-sm dark:prose-invert max-w-none">
                            <ReactMarkdown
                              components={{
                                p: ({ children }) => <p className="mb-2 leading-relaxed text-sm">{children}</p>,
                                strong: ({ children }) => <strong className="font-bold">{children}</strong>,
                                ul: ({ children }) => <ul className="list-disc pl-4 mb-2 space-y-1 text-sm">{children}</ul>,
                                ol: ({ children }) => <ol className="list-decimal pl-4 mb-2 space-y-1 text-sm">{children}</ol>,
                                li: ({ children }) => <li className="text-sm">{children}</li>,
                                code: ({ children }) => <code className="px-1 py-0.5 rounded bg-background/50 text-xs">{children}</code>,
                                pre: ({ children }) => <pre className="p-2 rounded-lg bg-background/50 overflow-x-auto text-xs mb-2">{children}</pre>,
                              }}
                            >
                              {msg.content}
                            </ReactMarkdown>
                          </div>
                          {/* Timestamp */}
                          {msg.timestamp && (
                            <div className="flex items-center gap-1 mt-2 text-[10px] text-muted-foreground/60">
                              <Clock className="h-2.5 w-2.5" />
                              {formatTimestamp(msg.timestamp)}
                            </div>
                          )}
                          {/* Action buttons row */}
                          <div className="flex items-center gap-1 mt-2 pt-2 border-t border-border/20">
                            <button
                              onClick={() => speakText(msg.content, msg.id)}
                              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors px-1.5 py-1 rounded-md hover:bg-accent/50"
                            >
                              <Volume2 className={`h-3 w-3 ${speakingId === msg.id ? "text-primary animate-pulse" : ""}`} />
                              {speakingId === msg.id ? "Stop" : "Listen"}
                            </button>
                            <button
                              onClick={() => {
                                setFeedbackMap((prev) => ({ ...prev, [msg.id]: prev[msg.id] === "up" ? undefined : "up" }));
                                if (feedbackMap[msg.id] !== "up") toast.success("Thanks for your feedback!");
                              }}
                              className={`p-1 rounded-md transition-colors ${
                                feedbackMap[msg.id] === "up"
                                  ? "text-emerald-500 bg-emerald-500/10"
                                  : "text-muted-foreground hover:text-emerald-500 hover:bg-accent/50"
                              }`}
                            >
                              <ThumbsUp className="h-3 w-3" />
                            </button>
                            <button
                              onClick={() => {
                                setFeedbackMap((prev) => ({ ...prev, [msg.id]: prev[msg.id] === "down" ? undefined : "down" }));
                                if (feedbackMap[msg.id] !== "down") toast.success("Thanks for your feedback!");
                              }}
                              className={`p-1 rounded-md transition-colors ${
                                feedbackMap[msg.id] === "down"
                                  ? "text-red-500 bg-red-500/10"
                                  : "text-muted-foreground hover:text-red-500 hover:bg-accent/50"
                              }`}
                            >
                              <ThumbsDown className="h-3 w-3" />
                            </button>
                            <button
                              onClick={regenerateResponse}
                              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors px-1.5 py-1 rounded-md hover:bg-accent/50 ml-auto"
                            >
                              <RefreshCw className="h-3 w-3" />
                              Regenerate
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div>
                          <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                          {msg.timestamp && (
                            <div className="flex items-center gap-1 mt-2 text-[10px] text-primary-foreground/60 justify-end">
                              <Clock className="h-2.5 w-2.5" />
                              {formatTimestamp(msg.timestamp)}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              {loading && (
                <div className="flex gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg gradient-bg shrink-0">
                    <Bot className="h-4 w-4 text-white" />
                  </div>
                  <div className="flex-1 max-w-[80%] rounded-2xl p-4 bg-muted/80 backdrop-blur-sm border border-border/40">
                    <div className="flex items-center gap-1.5">
                      {[0, 1, 2].map((i) => (
                        <motion.div
                          key={i}
                          animate={{ y: [0, -6, 0], opacity: [0.4, 1, 0.4] }}
                          transition={{
                            duration: 0.8,
                            repeat: Infinity,
                            delay: i * 0.15,
                          }}
                          className="h-2.5 w-2.5 rounded-full gradient-bg"
                        />
                      ))}
                      <span className="text-xs text-muted-foreground ml-2">AI is thinking...</span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </ScrollArea>

        {/* Input */}
        <div className="p-4 border-t border-border/40">
          <div className="flex gap-2 max-w-3xl mx-auto">
            <div className="flex-1 relative">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="Ask a question about your document..."
                className="w-full resize-none rounded-xl border border-border bg-background/80 backdrop-blur-sm px-4 py-2.5 text-sm input-focus-ring min-h-[44px] max-h-32"
                rows={1}
              />
            </div>
            <Button
              variant="outline"
              size="icon"
              onClick={recording ? stopRecording : startRecording}
              disabled={transcribing}
              className={`h-11 w-11 shrink-0 ${
                recording
                  ? "bg-red-500 text-white hover:bg-red-600 border-red-500 animate-pulse"
                  : ""
              }`}
              title={recording ? "Stop recording" : "Voice input"}
            >
              {transcribing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : recording ? (
                <MicOff className="h-4 w-4" />
              ) : (
                <Mic className="h-4 w-4" />
              )}
            </Button>
            <Button
              onClick={() => sendMessage()}
              disabled={loading || !input.trim()}
              className="gradient-bg text-white h-11 px-4"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
          {selectedDoc && (
            <p className="text-xs text-muted-foreground text-center mt-2">
              <FileText className="h-3 w-3 inline mr-1" />
              Chatting with document context
            </p>
          )}
        </div>
      </Card>
    </div>
  );
}
