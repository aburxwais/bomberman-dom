import { Request, Response } from "express";
import { chatService } from "../services/chatService";

export const getChatHistory = (_req: Request, res: Response) => {
  try {
    const data = chatService.getHistory();
    res.status(200).json({ success: true, data });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, error: "Failed to retrieve chat history: " + error?.message });
  }
};
