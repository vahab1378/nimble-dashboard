export interface ForecastDay {
  day: string;
  condition: string;
  temp: string;
}

export interface WeatherData {
  location: string;
  temperature: string;
  condition: string;
  humidity: string;
  wind: string;
  description: string;
  localTime: string;
  localDate: string;
  forecast: ForecastDay[];
}

export interface GroundingChunk {
  web?: {
    uri?: string;
    title?: string;
  };
}