"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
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
  const messagesEndRef = useRef<HTMLDivElement>(null);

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

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-4 max-w-7xl mx-auto">
      {/* Chat sidebar */}
      <Card className="hidden lg:flex w-64 flex-col shrink-0">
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
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-left transition-colors ${
                    activeChat === chat.id
                      ? "bg-accent text-foreground"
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
      <Card className="flex-1 flex flex-col min-h-0">
        {/* Chat header */}
        <div className="flex items-center justify-between p-4 border-b border-border/40">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg gradient-bg shrink-0">
              <Bot className="h-4 w-4 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">AI Legal Chat</p>
              <p className="text-xs text-muted-foreground">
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
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl gradient-bg shadow-lg mb-4">
                <Sparkles className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-lg font-semibold mb-2">
                Chat with your documents
              </h3>
              <p className="text-sm text-muted-foreground mb-6 max-w-md">
                Ask questions about your contracts and get AI-powered answers
                grounded in your uploaded documents.
              </p>
              <div className="grid sm:grid-cols-2 gap-2 max-w-md w-full">
                {suggestedQuestions.map((q) => (
                  <Button
                    key={q}
                    variant="outline"
                    size="sm"
                    onClick={() => sendMessage(q)}
                    className="justify-start text-left h-auto py-2"
                  >
                    {q}
                  </Button>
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
                          : "bg-muted"
                      }`}
                    >
                      <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              {loading && (
                <div className="flex gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg gradient-bg shrink-0">
                    <Bot className="h-4 w-4 text-white" />
                  </div>
                  <div className="flex-1 rounded-2xl p-3 bg-muted">
                    <div className="flex gap-1">
                      {[0, 1, 2].map((i) => (
                        <motion.div
                          key={i}
                          animate={{ y: [0, -5, 0] }}
                          transition={{
                            duration: 0.6,
                            repeat: Infinity,
                            delay: i * 0.1,
                          }}
                          className="h-2 w-2 rounded-full bg-muted-foreground/50"
                        />
                      ))}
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
                className="w-full resize-none rounded-xl border border-border bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary min-h-[44px] max-h-32"
                rows={1}
              />
            </div>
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
