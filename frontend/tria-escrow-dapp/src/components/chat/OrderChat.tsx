"use client";

import { useState, useEffect, useRef } from "react";
import { useAccount } from "wagmi";
import { pusherClient } from "@/lib/pusher";
import {
  sendMessageAction,
  getOrderMessagesAction,
  markMessagesAsReadAction,
  uploadImageAction,
} from "./actions";
import toast from "react-hot-toast";
import Image from "next/image";

type Message = {
  id: string;
  content: string;
  imageUrl?: string | null;
  type: "TEXT" | "SYSTEM" | "IMAGE";
  createdAt: Date;
  sender: {
    address: string;
    displayName: string | null;
  };
};

type Props = {
  orderId: string;
  merchantAddress: string;
  buyerAddress: string;
  adminAddress: string;
};

export default function OrderChat({
  orderId,
  merchantAddress,
  buyerAddress,
  adminAddress,
}: Props) {
  const { address } = useAccount();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadMessages();
  }, [orderId]);

  useEffect(() => {
    if (!orderId) return;

    const channel = pusherClient.subscribe(`order-${orderId}`);
    channelRef.current = channel;

    channel.bind("new-message", (data: Message) => {
      setMessages((prev) => [...prev, data]);
      scrollToBottom();
    });

    return () => {
      channel.unbind_all();
      channel.unsubscribe();
    };
  }, [orderId]);

  useEffect(() => {
    if (address && messages.length > 0) {
      markMessagesAsReadAction({ orderId, userAddress: address });
    }
  }, [messages, address, orderId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadMessages = async () => {
    setLoading(true);
    const result = await getOrderMessagesAction(orderId);
    if (result.ok) {
      setMessages(result.messages || []);
    }
    setLoading(false);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim() || !address) return;

    setSending(true);
    const result = await sendMessageAction({
      orderId,
      senderAddress: address,
      content: inputMessage.trim(),
    });

    if (result.ok) {
      setInputMessage("");
    } else {
      toast.error("Failed to send message");
    }
    setSending(false);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !address) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowedTypes.includes(file.type)) {
      toast.error("Only images (JPEG, PNG, WebP, GIF) are allowed");
      return;
    }

    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error("Image too large. Max size is 5MB");
      return;
    }

    setUploadingImage(true);
    const uploadToast = toast.loading("Uploading image...");

    try {
      const formData = new FormData();
      formData.append("image", file);
      formData.append("orderId", orderId);
      formData.append("senderAddress", address);

      const result = await uploadImageAction(formData);

      if (result.ok) {
        toast.success("Image uploaded", { id: uploadToast });
      } else {
        toast.error(result.error || "Failed to upload image", {
          id: uploadToast,
        });
      }
    } catch (error) {
      console.error("Upload error:", error);
      toast.error("Failed to upload image", { id: uploadToast });
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const isMessageFromCurrentUser = (senderAddress: string) => {
    return address?.toLowerCase() === senderAddress.toLowerCase();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
      </div>
    );
  }

  return (
    <div className="bg-[#0a1117] border border-white/10 rounded-2xl overflow-hidden flex flex-col h-[600px]">
      <div className="bg-white/5 border-b border-white/10 p-4">
        <h3 className="text-white font-semibold">Order Chat</h3>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-12 h-12 rounded-full bg-purple-500/10 flex items-center justify-center mx-auto mb-3">
              <svg
                className="w-6 h-6 text-purple-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                />
              </svg>
            </div>
            <p className="text-gray-400 text-sm">No messages yet</p>
            <p className="text-gray-500 text-xs mt-1">
              Start the conversation!
            </p>
          </div>
        ) : (
          <>
            {messages.map((message) => {
              const isCurrentUser = isMessageFromCurrentUser(
                message.sender.address
              );
              const isSystemMessage = message.type === "SYSTEM";
              const isImageMessage = message.type === "IMAGE";

              if (isSystemMessage) {
                return (
                  <div key={message.id} className="flex justify-center">
                    <div className="bg-white/5 border border-white/10 rounded-lg px-4 py-2 max-w-md">
                      <p className="text-xs text-gray-400 text-center">
                        {message.content}
                      </p>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={message.id}
                  className={`flex ${
                    isCurrentUser ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[70%] ${
                      isCurrentUser ? "order-2" : "order-1"
                    }`}
                  >
                    {!isCurrentUser && (
                      <p className="text-xs text-gray-400 mb-1 ml-2">
                        {message.sender.displayName ||
                          `${message.sender.address.slice(
                            0,
                            6
                          )}...${message.sender.address.slice(-4)}`}
                      </p>
                    )}
                    <div
                      className={`rounded-2xl px-4 py-3 ${
                        isCurrentUser
                          ? "bg-purple-500 text-white"
                          : "bg-white/10 text-white"
                      }`}
                    >
                      {isImageMessage && message.imageUrl ? (
                        <div className="space-y-2">
                          <div className="relative w-full h-48 rounded-lg overflow-hidden bg-black/20">
                            <Image
                              src={message.imageUrl}
                              alt={message.content}
                              fill
                              className="object-contain cursor-pointer hover:opacity-90 transition-opacity"
                              onClick={() =>
                                window.open(message.imageUrl!, "_blank")
                              }
                              unoptimized
                            />
                          </div>
                          <p className="text-xs opacity-70">
                            {message.content}
                          </p>
                        </div>
                      ) : (
                        <p className="text-sm break-words">{message.content}</p>
                      )}

                      <p
                        className={`text-xs mt-1 ${
                          isCurrentUser ? "text-purple-200" : "text-gray-400"
                        }`}
                      >
                        {new Date(message.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      <form
        onSubmit={handleSendMessage}
        className="border-t border-white/10 p-4"
      >
        <div className="flex gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleImageUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadingImage}
            className="px-3 py-3 bg-white/5 border border-white/10 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            title="Upload image"
          >
            {uploadingImage ? (
              <svg
                className="animate-spin h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
            ) : (
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            )}
          </button>

          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            placeholder="Type your message..."
            disabled={sending || uploadingImage}
            className="flex-1 px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-white/20 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={sending || !inputMessage.trim() || uploadingImage}
            className="px-6 py-3 bg-purple-500 text-white rounded-xl font-semibold hover:bg-purple-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {sending ? (
              <svg
                className="animate-spin h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
            ) : (
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                />
              </svg>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
