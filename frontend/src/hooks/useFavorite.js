import { createContext, useContext } from 'react';

export const FavoriteContext = createContext(null);

export const useFavorite = () => useContext(FavoriteContext);
