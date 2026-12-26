export type MapStop = {
  id: string;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  visited?: boolean;
};

export type ElevationSample = {
  latitude: number;
  longitude: number;
  elevation: number | null;
  status: "loading" | "success" | "error";
};

export type LocationSample = {
  latitude: number;
  longitude: number;
  accuracy: number;
};