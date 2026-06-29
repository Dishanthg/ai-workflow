// src/store/canvasStore.js
import { create } from "zustand";
import api from "../api/axios.js";

export const useCanvasStore = create((set, get) => ({
  nodes: [],
  edges: [],
  selectedNodeId: null,
  pipelineName: "Untitled Pipeline",

  setNodes: (nodes) =>
    set((s) => ({ nodes: typeof nodes === "function" ? nodes(s.nodes) : nodes })),
  setEdges: (edges) =>
    set((s) => ({ edges: typeof edges === "function" ? edges(s.edges) : edges })),
  addNode: (node) => set((s) => ({ nodes: [...s.nodes, node] })),
  updateNodeData: (id, data) =>
    set((s) => ({
      nodes: s.nodes.map((n) =>
        n.id === id ? { ...n, data: { ...n.data, ...data } } : n
      ),
    })),
  removeNode: (id) =>
    set((s) => ({
      nodes: s.nodes.filter((n) => n.id !== id),
      edges: s.edges.filter((e) => e.source !== id && e.target !== id),
      selectedNodeId: s.selectedNodeId === id ? null : s.selectedNodeId,
    })),
  setSelectedNodeId: (id) => set({ selectedNodeId: id }),
  setPipelineName: (name) => set({ pipelineName: name }),

  reset: () => set({ nodes: [], edges: [], selectedNodeId: null, pipelineName: "Untitled Pipeline" }),

  loadPipeline: async (pipelineId) => {
    const { data } = await api.get(`/pipelines/${pipelineId}`);
    set({
      nodes: data.nodes || [],
      edges: data.edges || [],
      pipelineName: data.name || "Untitled Pipeline",
      selectedNodeId: null,
    });
  },

  savePipeline: async (pipelineId) => {
    const { nodes, edges, pipelineName } = get();
    await api.put(`/pipelines/${pipelineId}`, {
      name: pipelineName,
      nodes,
      edges,
    });
  },
}));
