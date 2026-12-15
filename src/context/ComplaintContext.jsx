// Complaint State Hook & Bridge (Powered by Redux Toolkit)

import { useEffect, useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
  fetchComplaints,
  addComplaint as addComplaintThunk,
  updateComplaint as updateComplaintThunk,
  resetComplaints as resetComplaintsThunk,
  toggleSimulateError as toggleSimulateErrorAction,
  clearError as clearErrorAction,
  clearActionMessage as clearActionMessageAction,
  selectAllComplaints,
  selectIsLoading,
  selectIsSubmitting,
  selectComplaintError,
  selectActionMessage,
  selectSimulateError,
} from '../store/slices/complaintsSlice';

/**
 * Provider wrapper for initial state seeding via Redux Toolkit
 */
export function ComplaintProvider({ children }) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatch(fetchComplaints());
  }, [dispatch]);

  return children;
}

/**
 * Custom hook to consume complaints state and operations (backed 100% by Redux Toolkit)
 */
export function useComplaints() {
  const dispatch = useAppDispatch();

  const complaints = useAppSelector(selectAllComplaints);
  const isLoading = useAppSelector(selectIsLoading);
  const isSubmitting = useAppSelector(selectIsSubmitting);
  const error = useAppSelector(selectComplaintError);
  const actionMessage = useAppSelector(selectActionMessage);
  const simulateError = useAppSelector(selectSimulateError);

  const loadComplaints = useCallback(() => {
    return dispatch(fetchComplaints()).unwrap();
  }, [dispatch]);

  const addComplaint = useCallback(
    (complaintData) => {
      return dispatch(addComplaintThunk(complaintData)).unwrap();
    },
    [dispatch]
  );

  const updateComplaint = useCallback(
    (id, updates) => {
      return dispatch(updateComplaintThunk({ id, updates })).unwrap();
    },
    [dispatch]
  );

  const getComplaintById = useCallback(
    (id) => {
      if (!id) return null;
      const cleanId = id.trim().toUpperCase();
      return (
        complaints.find((c) => c.id.trim().toUpperCase() === cleanId) || null
      );
    },
    [complaints]
  );

  const resetToDefaultData = useCallback(() => {
    return dispatch(resetComplaintsThunk()).unwrap();
  }, [dispatch]);

  const toggleSimulateError = useCallback(() => {
    dispatch(toggleSimulateErrorAction());
  }, [dispatch]);

  const clearError = useCallback(() => {
    dispatch(clearErrorAction());
  }, [dispatch]);

  const clearActionMessage = useCallback(() => {
    dispatch(clearActionMessageAction());
  }, [dispatch]);

  return {
    complaints,
    isLoading,
    isSubmitting,
    error,
    actionMessage,
    simulateError,
    loadComplaints,
    addComplaint,
    updateComplaint,
    getComplaintById,
    resetToDefaultData,
    toggleSimulateError,
    clearError,
    clearActionMessage,
  };
}

export default useComplaints;
