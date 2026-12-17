import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { render } from '@testing-library/react';
import authReducer from '../store/slices/authSlice';
import complaintsReducer from '../store/slices/complaintsSlice';
import uiReducer from '../store/slices/uiSlice';
import App from '../App';

export function createTestStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      complaints: complaintsReducer,
      ui: uiReducer,
    },
  });
}

export function renderAppAt(initialRoute = '/') {
  const store = createTestStore();
  const utils = render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[initialRoute]}>
        <App />
      </MemoryRouter>
    </Provider>
  );
  return { ...utils, store };
}
