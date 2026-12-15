// UI Slice (Redux Toolkit)

import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  // Table view preference for municipal officers ('compact' vs 'comfortable')
  tableDensity: 'comfortable',

  // Emergency or civic broadcast banner
  civicAlert: {
    visible: true,
    message: '🌿 Monsoon Sanitation Drive Active: High priority response for waterlogged and mixed waste zones.',
    level: 'info', // 'info' | 'warning' | 'alert'
  },
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleTableDensity: (state) => {
      state.tableDensity = state.tableDensity === 'comfortable' ? 'compact' : 'comfortable';
    },
    setTableDensity: (state, action) => {
      state.tableDensity = action.payload;
    },
    setCivicAlert: (state, action) => {
      state.civicAlert = {
        visible: true,
        message: action.payload.message || action.payload,
        level: action.payload.level || 'info',
      };
    },
    dismissCivicAlert: (state) => {
      state.civicAlert.visible = false;
    },
  },
});

export const {
  toggleTableDensity,
  setTableDensity,
  setCivicAlert,
  dismissCivicAlert,
} = uiSlice.actions;

// Selectors
export const selectTableDensity = (state) => state.ui.tableDensity;
export const selectCivicAlert = (state) => state.ui.civicAlert;

export default uiSlice.reducer;
