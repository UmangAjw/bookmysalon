import React, { createContext, useContext, useEffect, useState } from "react";
import { getAllSalons } from "../api/salonApi";
import type { Salon } from "../types/salon";

interface EndUserContextType {
  salons: Salon[];
  filteredSalons: Salon[];
  cities: string[];
  city: string;
  searchTerm: string;
  loading: boolean;
  setCity: (city: string) => void;
  setSearchTerm: (term: string) => void;
  refetchSalons: () => Promise<void>;
}

const EndUserContext = createContext<EndUserContextType | undefined>(undefined);

export const EndUserProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [salons, setSalons] = useState<Salon[]>([]);
  const [filteredSalons, setFilteredSalons] = useState<Salon[]>([]);
  const [cities, setCities] = useState<string[]>(["All Cities"]);
  const [city, setCity] = useState("All Cities");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);

  /** Fetch salons once */
  const fetchSalons = async () => {
    try {
      setLoading(true);
      const response = await getAllSalons();
      const data = response.data;
      setSalons(data);
      setFilteredSalons(data);
      const uniqueCities = Array.from(
        new Set(data.map((s: Salon) => s.address.city))
      );
      setCities(["All Cities", ...uniqueCities]);
    } catch (err) {
      console.error("Failed to load salons:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSalons();
  }, []);

  /** Filter when searchTerm or city changes */
  useEffect(() => {
    let filtered = salons;
    if (city !== "All Cities") {
      filtered = filtered.filter(
        (s) => s.address.city.toLowerCase() === city.toLowerCase()
      );
    }
    if (searchTerm.trim() !== "") {
      filtered = filtered.filter((s) =>
        s.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    setFilteredSalons(filtered);
  }, [city, searchTerm, salons]);

  return (
    <EndUserContext.Provider
      value={{
        salons,
        filteredSalons,
        cities,
        city,
        searchTerm,
        loading,
        setCity,
        setSearchTerm,
        refetchSalons: fetchSalons,
      }}
    >
      {children}
    </EndUserContext.Provider>
  );
};

export const useEndUser = () => {
  const ctx = useContext(EndUserContext);
  if (!ctx) throw new Error("useEndUser must be used within EndUserProvider");
  return ctx;
};
