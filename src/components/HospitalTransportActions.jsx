import React from 'react';
import { Navigation, Car } from 'lucide-react';

const UBER_SUPPORTED_AREAS = [
    'kochi', 'ernakulam', 'kozhikode', 'calicut',
    'thiruvananthapuram', 'trivandrum', 'thrissur'
];

export default function HospitalTransportActions({ hospitalName, location, lat, lng }) {
    const combinedDestination = [hospitalName, location].filter(Boolean).join(', ') || 'Nearest Hospital';

    const searchScope = `${hospitalName || ''} ${location || ''}`.toLowerCase();
    const isUberAvailable = UBER_SUPPORTED_AREAS.some(area => searchScope.includes(area));

    const openGoogleMapsRoute = () => {
        const destination = lat && lng
            ? `${lat},${lng}`
            : encodeURIComponent(combinedDestination);
        const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
        window.open(mapsUrl, '_blank', 'noopener,noreferrer');
    };

    const openUber = () => {
        const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

        if (isMobile) {
            // Launches installed Uber app on phone
            let mobileUrl = `https://m.uber.com/ul/?action=setPickup&pickup=my_location&dropoff[formatted_address]=${encodeURIComponent(combinedDestination)}`;
            if (lat && lng && !isNaN(Number(lat)) && !isNaN(Number(lng))) {
                mobileUrl += `&dropoff[latitude]=${lat}&dropoff[longitude]=${lng}`;
            }
            window.location.href = mobileUrl;
        } else {
            // Desktop: Opens /go/pickup with addressLine1 to pre-fill the drop-off field
            const dropData = {
                addressLine1: hospitalName || combinedDestination,
                addressLine2: location || ''
            };
            if (lat && lng && !isNaN(Number(lat)) && !isNaN(Number(lng))) {
                dropData.latitude = Number(lat);
                dropData.longitude = Number(lng);
            }
            const desktopUrl = `https://m.uber.com/go/pickup?drop[0]=${encodeURIComponent(JSON.stringify(dropData))}`;
            window.open(desktopUrl, '_blank', 'noopener,noreferrer');
        }
    };

    return (
        <div className="flex items-center gap-2 mt-4 pt-3 border-t border-neutral-800/80">
            {/* Google Maps Directions: Always available */}
            <button
                type="button"
                onClick={openGoogleMapsRoute}
                className="flex-1 flex items-center justify-center gap-1.5 bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-semibold py-2 px-3 rounded-lg border border-blue-500/40 hover:border-blue-500/70 shadow-sm transition active:scale-[0.98] cursor-pointer"
                title="View driving directions on Google Maps"
            >
                <Navigation size={14} className="text-blue-400" />
                <span>Directions</span>
            </button>

            {/* Conditionally rendered Uber button */}
            {isUberAvailable && (
                <button
                    type="button"
                    onClick={openUber}
                    className="flex-1 flex items-center justify-center gap-1.5 bg-[#121215] hover:bg-neutral-900 text-white text-xs font-semibold py-2 px-3 rounded-lg border border-red-500/40 hover:border-red-500/70 shadow-sm transition active:scale-[0.98] cursor-pointer"
                    title="Book an Uber ride to this hospital"
                >
                    <Car size={14} className="text-red-500" />
                    <span>Ride with Uber</span>
                </button>
            )}
        </div>
    );
}