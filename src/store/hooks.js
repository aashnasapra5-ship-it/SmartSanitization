// Redux Toolkit Custom Hooks

import { useDispatch, useSelector } from 'react-redux';

/**
 * Custom typed / unified dispatch hook
 */
export const useAppDispatch = () => useDispatch();

/**
 * Custom selector hook
 */
export const useAppSelector = useSelector;
