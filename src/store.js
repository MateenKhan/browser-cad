import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';

export const useStore = create((set, get) => ({
  objects: [],
  selectedIds: [],
  mode: 'select', // select, measure
  measurePoints: [],
  
  addObject: (type, props = {}) => set((state) => ({
    objects: [...state.objects, {
      id: uuidv4(),
      type,
      position: [0, 0.5, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      color: '#' + Math.floor(Math.random()*16777215).toString(16),
      text: "HELLO", // Default text
      groupId: null,
      ...props
    }]
  })),

  selectObject: (id, multi) => set((state) => {
    if (state.mode === 'measure') return state;
    return { selectedIds: multi ? [...state.selectedIds, id] : [id] };
  }),

  updateObject: (id, newData) => set((state) => ({
    objects: state.objects.map(obj => obj.id === id ? { ...obj, ...newData } : obj)
  })),

  deleteSelected: () => set((state) => ({
    objects: state.objects.filter(obj => !state.selectedIds.includes(obj.id)),
    selectedIds: []
  })),

  groupSelected: () => set((state) => {
    if (state.selectedIds.length < 2) return state;
    const newGroupId = uuidv4();
    return {
      objects: state.objects.map(obj => 
        state.selectedIds.includes(obj.id) ? { ...obj, groupId: newGroupId } : obj
      ),
      selectedIds: [] // Deselect after grouping
    };
  }),

  ungroupSelected: () => set((state) => {
    // Find groups associated with selection and clear their groupId
    const groupsToUngroup = state.objects
      .filter(obj => state.selectedIds.includes(obj.id) && obj.groupId)
      .map(obj => obj.groupId);
      
    return {
      objects: state.objects.map(obj => 
        groupsToUngroup.includes(obj.groupId) ? { ...obj, groupId: null } : obj
      )
    };
  }),

  setMode: (mode) => set({ mode, measurePoints: [] }),
  
  addMeasurePoint: (point) => set((state) => {
    if (state.measurePoints.length >= 2) return { measurePoints: [point] };
    return { measurePoints: [...state.measurePoints, point] };
  }),
}));