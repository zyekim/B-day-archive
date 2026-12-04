"use client";

import { createContext, useContext } from "react";

export type SampleBoardActions = {
  like: (photoId: string) => void;
  addNote: (author: string, message: string) => void;
  addPhoto: (file: File, caption: string) => void;
};

export const SampleBoardContext = createContext<SampleBoardActions | null>(null);
export const useSampleBoard = () => useContext(SampleBoardContext);
