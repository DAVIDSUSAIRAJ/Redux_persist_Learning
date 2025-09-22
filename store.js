import { configureStore, combineReducers } from '@reduxjs/toolkit';
import createReducer from './rootReducer';
import storage from "redux-persist/lib/storage";
import { persistReducer } from "redux-persist";
import localForage from 'localforage';
import transform from './transform';

import someReducer from './features/someSlice'; // Example reducer
import authReducer from './features/authSlice'; // Example reducer

  export const storage = localForage.createInstance({
	name: 'sonata-db',
	storeName: 'sonata-store'
})
    sessionStorage.setItem("tabKey", Date.now())
const tabId = sessionStorage.getItem(tabKey) || Date.now();//while we open each tab, we set one unique key in indexeddb(usage: we can work with different tab and with differen vessel in one(dev,test,hl,esl...) env)
// const persistConfig = {
// 	key: "bcap",
// 	version: 2,
// 	storage:localForage,
// 	transforms: [transform],
//   };

  export const persistConfig = {
	key: `sonata:${tabId}`,
	storage,
	version: 1,
	stateReconciler: autoMergeLevel2,
	transforms: [transform],
	blacklist: ['fuse', 'allBayPlan', 'crane', 'merger', 'metaData']
}
 
// Combine your reducers
const rootReducer = combineReducers({
  some: someReducer,
  auth: authReducer,
});

  const getRootReducer = (combinedReducers) => {
	return (state, action) => {
		if (action.type === 'auth/user/userLoggedOut') {
			return combinedReducers(undefined, action)
		}
        if(action.type === 'auth/user/particularStateRest') {
            let newState = {...state,some:undefined}
            return combinedReducers(newState,action)
        }
		return combinedReducers(state, action)
	}
}

if (process.env.NODE_ENV === 'development' && module.hot) {
	module.hot.accept('./rootReducer', () => {
		const newRootReducer = require('./rootReducer').default;
		 store.replaceReducer(persistReducer(persistConfig, getRootReducer(newRootReducer.createReducer())));
	});
}

const middlewares = [];

if (process.env.NODE_ENV === 'development') {
	const { createLogger } = require(`redux-logger`);
	const logger = createLogger({ collapsed: (getState, action, logEntry) => !logEntry.error });

	middlewares.push(logger);
}

const reducer = getRootReducer(rootReducer);
const persistedRootReducer = persistReducer(persistConfig, reducer)

const store = configureStore({
	reducer: persistedRootReducer,
	middleware: getDefaultMiddleware =>
		getDefaultMiddleware({
			immutableCheck: false,
			serializableCheck: false
		}).concat(middlewares),
	devTools: process.env.NODE_ENV === 'development'
});

store.asyncReducers = {};

export const injectReducer = (key, reducer) => {
	if (store.asyncReducers[key]) {
		return false;
	}
	store.asyncReducers[key] = reducer;
	store.replaceReducer(persistReducer(persistConfig, getRootReducer(createReducer(store.asyncReducers))));
	return store;
};

export default store;
