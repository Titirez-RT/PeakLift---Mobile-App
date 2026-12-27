// the one local profile, shared by every page
import { createContext, useContext, useEffect, useState } from "react";
import { api } from "./api";
import { applyColors } from "./theme";

const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const [me, setMe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .get("/users/me")
      .then(setMe)
      .catch(setError)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => applyColors(me?.colors), [me?.colors]);

  return <SessionContext.Provider value={{ me, setMe, loading, error }}>{children}</SessionContext.Provider>;
}

export const useSession = () => useContext(SessionContext);
