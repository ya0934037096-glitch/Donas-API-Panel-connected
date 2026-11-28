import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";

const ProjectsContext = createContext({ projects: [], loaded: false, reload: async () => [] });

export const ProjectsProvider = ({ children }) => {
  const [projects, setProjects] = useState([]);
  const [loaded, setLoaded] = useState(false);

  const reload = useCallback(
    () =>
      api.get("/projects").then((r) => {
        setProjects(r.data);
        setLoaded(true);
        return r.data;
      }),
    []
  );

  useEffect(() => {
    reload().catch(() => setLoaded(true));
  }, [reload]);

  return <ProjectsContext.Provider value={{ projects, loaded, reload }}>{children}</ProjectsContext.Provider>;
};

export const useProjects = () => useContext(ProjectsContext);
