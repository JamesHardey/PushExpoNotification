import { useEffect, useState, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { Platform } from "react-native";

// Replace with your backend connection string
// Android Emulator: 10.0.2.2
// iOS Simulator: localhost
// Physical Device: Your Machine's LAN IP (e.g., 192.168.1.x)
const SOCKET_URL = "http://10.25.178.163:3000";

export interface Message {
  id: string;
  text: string;
  sender: "me" | "other";
  timestamp: number;
}

export const useChat = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const socket = useRef<Socket | null>(null);

  useEffect(() => {
    socket.current = io(SOCKET_URL);

    socket.current.on("connect", () => {
      console.log("Connected to chat server");
    });

    socket.current.on("chat message", (msg: string) => {
      // If the message is just a string, wrapper it
      const newMessage: Message = {
        id: Math.random().toString(),
        text: msg,
        sender: "other", // Ideally backend sends sender info
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, newMessage]);
    });

    return () => {
      socket.current?.disconnect();
    };
  }, []);

  const sendMessage = (text: string) => {
    if (socket.current) {
      socket.current.emit("chat message", text);
      // Optimistically add to list or wait for server reflection?
      // If server broadcasts to everyone including sender:
      // We'll receive it in 'chat message' handler.
      // But to differentiate 'me' vs 'other', we might need logic.
      // For simplicity now, let's assume server broadcasts back and we handle it there.
    }
  };

  return { messages, sendMessage };
};
