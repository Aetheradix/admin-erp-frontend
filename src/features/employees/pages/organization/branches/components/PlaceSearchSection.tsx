import { AnimatePresence, motion } from 'framer-motion';
import { MapPin, RefreshCw, Search } from 'lucide-react';
import { Card, Input } from 'antd';
import type { GeocodingResult } from '@/services/geocodingService';

interface PlaceSearchSectionProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  searchResults: GeocodingResult[];
  isSearching: boolean;
  showSuggestions: boolean;
  onShowSuggestions: (show: boolean) => void;
  onClearSearch: () => void;
  onSelectLocation: (place: GeocodingResult) => void;
}

export function PlaceSearchSection({
  searchQuery,
  onSearchChange,
  searchResults,
  isSearching,
  showSuggestions,
  onShowSuggestions,
  onClearSearch,
  onSelectLocation,
}: PlaceSearchSectionProps) {
  return (
    <Card
      size="small"
      style={{ background: '#EFF6FF', borderColor: '#BFDBFE', borderRadius: 12 }}
      className="relative">
      <div className="space-y-2">
        <label className="text-[11px] font-bold text-blue-700 uppercase tracking-wider flex items-center gap-1.5">
          <Search size={13} />
          <span>Search Place</span>
        </label>

        <Input
          allowClear
          placeholder="Search office building, tech park, street, or city (e.g. Indiranagar, Cyber City)..."
          value={searchQuery}
          onChange={(e) => {
            onSearchChange(e.target.value);
            if (!e.target.value) onClearSearch();
          }}
          onFocus={() => searchResults.length > 0 && onShowSuggestions(true)}
          suffix={isSearching ? <RefreshCw size={14} className="animate-spin text-blue-600" /> : null}
        />

        <AnimatePresence>
          {showSuggestions && searchResults.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              className="absolute z-50 left-3 right-3 top-full mt-1 bg-white rounded-xl border border-slate-200 shadow-xl max-h-56 overflow-y-auto divide-y divide-slate-100">
              {searchResults.map((place) => (
                <button
                  key={place.placeId}
                  type="button"
                  onClick={() => onSelectLocation(place)}
                  className="w-full text-left p-3 hover:bg-slate-50 transition-colors flex items-start gap-2.5 cursor-pointer">
                  <MapPin size={16} className="text-blue-600 shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-slate-900 truncate">{place.name}</div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      {place.address}
                    </div>
                    <div className="text-[10px] text-blue-600 font-mono mt-0.5">
                      {place.latitude.toFixed(4)}°, {place.longitude.toFixed(4)}°
                    </div>
                  </div>
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Card>
  );
}
