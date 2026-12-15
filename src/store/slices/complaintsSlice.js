// Complaints Slice (Redux Toolkit)

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import * as complaintService from '../../services/complaintService';

// Async Thunks
export const fetchComplaints = createAsyncThunk(
  'complaints/fetchComplaints',
  async (_, { rejectWithValue }) => {
    try {
      const data = await complaintService.fetchComplaints();
      return data;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to load complaints from service.');
    }
  }
);

export const addComplaint = createAsyncThunk(
  'complaints/addComplaint',
  async (complaintData, { rejectWithValue }) => {
    try {
      const created = await complaintService.createComplaint(complaintData);
      return created;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to submit complaint.');
    }
  }
);

export const updateComplaint = createAsyncThunk(
  'complaints/updateComplaint',
  async ({ id, updates }, { rejectWithValue }) => {
    try {
      const updated = await complaintService.updateComplaint(id, updates);
      return updated;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to update complaint.');
    }
  }
);

export const resetComplaints = createAsyncThunk(
  'complaints/resetComplaints',
  async (_, { rejectWithValue }) => {
    try {
      const resetList = await complaintService.resetMockData();
      return resetList;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to reset complaints data.');
    }
  }
);

const initialState = {
  items: [],
  isLoading: true,
  isSubmitting: false,
  error: null,
  actionMessage: null,
  simulateError: complaintService.isSimulatingNetworkError(),
};

const complaintsSlice = createSlice({
  name: 'complaints',
  initialState,
  reducers: {
    toggleSimulateError: (state) => {
      const nextVal = !state.simulateError;
      complaintService.setSimulateNetworkError(nextVal);
      state.simulateError = nextVal;
      state.actionMessage = {
        type: nextVal ? 'warning' : 'info',
        text: nextVal
          ? '⚠️ Simulated Network Error Mode ENABLED (operations will fail to show error states)'
          : '✅ Simulated Network Error Mode DISABLED (normal operations restored)',
      };
    },
    clearError: (state) => {
      state.error = null;
    },
    clearActionMessage: (state) => {
      state.actionMessage = null;
    },
    setActionMessage: (state, action) => {
      state.actionMessage = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Complaints
      .addCase(fetchComplaints.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchComplaints.fulfilled, (state, action) => {
        state.isLoading = false;
        state.items = action.payload;
      })
      .addCase(fetchComplaints.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || 'Failed to load complaints.';
      })

      // Add Complaint
      .addCase(addComplaint.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(addComplaint.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.items.unshift(action.payload);
        state.actionMessage = {
          type: 'success',
          text: `Complaint ${action.payload.id} submitted successfully!`,
        };
      })
      .addCase(addComplaint.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload || 'Failed to submit complaint.';
      })

      // Update Complaint
      .addCase(updateComplaint.pending, (state) => {
        state.error = null;
      })
      .addCase(updateComplaint.fulfilled, (state, action) => {
        const index = state.items.findIndex((c) => c.id === action.payload.id);
        if (index !== -1) {
          state.items[index] = action.payload;
        }
        state.actionMessage = {
          type: 'success',
          text: `Complaint ${action.payload.id} updated to "${action.payload.status}".`,
        };
      })
      .addCase(updateComplaint.rejected, (state, action) => {
        state.error = action.payload || 'Failed to update complaint.';
      })

      // Reset Complaints
      .addCase(resetComplaints.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(resetComplaints.fulfilled, (state, action) => {
        state.isLoading = false;
        state.items = action.payload;
        state.actionMessage = {
          type: 'info',
          text: 'Sample complaint records have been reset to default.',
        };
      })
      .addCase(resetComplaints.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || 'Failed to reset complaints.';
      });
  },
});

export const {
  toggleSimulateError,
  clearError,
  clearActionMessage,
  setActionMessage,
} = complaintsSlice.actions;

// Selectors
export const selectAllComplaints = (state) => state.complaints.items;
export const selectIsLoading = (state) => state.complaints.isLoading;
export const selectIsSubmitting = (state) => state.complaints.isSubmitting;
export const selectComplaintError = (state) => state.complaints.error;
export const selectActionMessage = (state) => state.complaints.actionMessage;
export const selectSimulateError = (state) => state.complaints.simulateError;
export const selectComplaintById = (state, id) => {
  if (!id) return null;
  const cleanId = id.trim().toUpperCase();
  return state.complaints.items.find((c) => c.id.trim().toUpperCase() === cleanId) || null;
};

export default complaintsSlice.reducer;
