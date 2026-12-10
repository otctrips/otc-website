"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import AppAnnouncementPopup from "@/components/AppAnnouncementPopup";

// ─── Types ────────────────────────────────────────────────────────────────────

type DateOption = {
  short: string;
  range: string;
  nights: number;
  note: string;
  pricePerPerson: number;
  totalCost: number;
};

type Hotel = {
  id: string;
  name: string;
  destination: string;
  city: string;
  image: string;
  images: string[];
  stars: number;
  address: string;
  distance: string;
  busPerPerson: number;
  dates: DateOption[];
  inclusions: string | null;
  sections: { title: string; items: string[] }[];
  priceDisplay: "per_person" | "total";
  clientSchedule: SchedulePayment[];
  busClientSchedule: SchedulePayment[];
};

type SchedulePayment = { label: string; amount: number; date: string };

type VenuePackage = {
  id: string;
  name: string;
  inclusions: string;
  pricePerPerson: number;
  isIncluded: boolean;
  displayPrice: string | null;
  // Optional: when set, the card shows a split pill and the chosen option sets the price
  durationOptions: { label: string; pricePerPerson: number; detail?: string }[] | null;
  address: string;
  imageUrl: string;
  design: "basic" | "options" | "menu";
  sections: { title: string; items: string[] }[];
  menu: VenueMenu | null;
  priceDisplay: "per_person" | "total";
  clientSchedule: SchedulePayment[];
};


type VenueMenu = {
  items: { name: string; price: number; qty: number }[];
  feedsPer: number;
  taxPct: number;
  gratuityPct: number;
  minSpend: number;
  fees?: { label: string; type: "percent" | "flat"; value: number }[];
};
  

type DestinationHotel = {
  id: string;
  name: string;
  address: string;
  stars: number;
  distance: string | null;
  imageUrl: string | null;
  perPerson: number;
  dateRange: string | null;
};

type DestinationPackage = {
  city: string;
  hotels: DestinationHotel[];
  venueName: string;
  venueAddress: string | null;
  venuePerPerson: number;
  venueInclusions: string | null;
};

type ProposalDB = {
  id: string;
  slug: string;
  group_name: string;
  destination: string;
  group_size: number;
  rooms: number;
  nights: number;
  tax_rate: number;
  message: string | null;
  currency: string | null;
  proposal_type: string | null;
  venue_city: string | null;
  hotel_per_person: number | null;
  venue_per_person: number | null;
  fixed_bus_per_person: number | null;
  bus_cost_per_person: number | null;
  venue_name: string | null;
  venue_address: string | null;
  venue_image_url: string | null;
  venue_inclusions: string | null;
  event_date: string | null;
  venue_stars: number | null;
  venue_distance: string | null;
  original_price_per_person: number | null;
  discount_label: string | null;
  payment_notes: string | null;
  has_bus: boolean | null;
  cruise_name: string | null;
  cruise_ship: string | null;
  cruise_sail_date: string | null;
  cruise_departs: string | null;
  cruise_ports: string | null;
  cruise_price_per_person: number | null;
  cruise_inclusions: string | null;
  cruise_exclusions: string | null;
  version: number | null;
};

// ─── Constants ────────────────────────────────────────────────────────────────

const CITY_TO_DESTINATION: Record<string, string> = {
  Nashville: "Nashville, TN",
  Savannah: "Savannah, GA",
  Miami: "Miami, FL",
  Austin: "Austin, TX",
};

function shortDateLabel(range: string): string {
  const m = range.match(/^([A-Za-z]+) (\d+)\s*[–-]\s*(\d+)/);
  if (!m) return range;
  return `${m[1].slice(0, 3)} ${m[2]}–${m[3]}`;
}

const INCLUSIONS = [
  { label: "Hotel Room Block",          sublabel: "Reserved exclusively for your group",                              icon: "ti-building" },
  { label: "Transportation",            sublabel: "Flights, charter buses, transfers, and everything in between",    icon: "ti-plane" },
  { label: "On-Site Coordinator",       sublabel: "Your point of contact the entire trip",                          icon: "ti-user" },
  { label: "Venue & Event Coordination",sublabel: "Sourcing and managing your event space",                         icon: "ti-calendar-event" },
  { label: "24/7 Trip Support",         sublabel: "A real person available at any hour",                            icon: "ti-phone" },
  { label: "And More",                  sublabel: "Every trip is custom built around your group's needs",           icon: "ti-plus" },
];

const CONTRACT_TEXT = `TRIP SERVICES AGREEMENT

This Trip Services Agreement ("Agreement") is entered into between OTC Trips, LLC ("OTC Trips" or "Company") and the undersigned client organization ("Client") as of the date signed below.

1. SERVICES

OTC Trips agrees to coordinate and arrange the group travel services described in the accompanying proposal, which may include hotel accommodations, transportation, flights, event venues, payment collection, itinerary management, on-site support, and other related travel services. All services are subject to availability and final confirmation by the applicable third-party vendors at the time of booking.

OTC Trips acts solely as a travel coordinator and intermediary between the Client and third-party service providers. OTC Trips does not own, operate, or control hotels, airlines, transportation companies, venues, or other travel suppliers and is not responsible for their acts, omissions, service interruptions, schedule changes, or operational decisions.

Any services, pricing, accommodations, transportation, or amenities referenced in the proposal are subject to modification based on vendor availability, operational requirements, or circumstances beyond OTC Trips' reasonable control.

2. PAYMENT SCHEDULE

The Client agrees to make all payments in accordance with the payment schedule outlined in the proposal, invoice, or other written payment schedule provided by OTC Trips. Any payment designated as due upon signing shall be payable upon execution of this Agreement.

The Client acknowledges and agrees that OTC Trips may enter into contractual commitments with hotels, transportation providers, venues, airlines, and other vendors based upon the Client's authorization to proceed. As a result, all payments made pursuant to this Agreement shall be subject to the cancellation and refund provisions set forth herein.

The Client acknowledges and agrees that it is solely responsible for all amounts due under this Agreement, regardless of whether the Client collects funds from individual travelers or third parties. Any unpaid balances shall remain the responsibility of the Client organization.

Failure to make payments by the specified due dates may result in cancellation of reservations, forfeiture of deposits, additional fees imposed by third-party vendors, suspension of services, or cancellation of the trip without refund.

3. CANCELLATION POLICY

All cancellations are subject to the terms, conditions, penalties, and refund policies imposed by the applicable third-party vendors, including but not limited to hotels, transportation providers, airlines, venues, and other travel suppliers.

The Client acknowledges that OTC Trips may enter into non-refundable or partially refundable contractual commitments with third-party vendors on the Client's behalf. As a result, payments made under this Agreement may become non-refundable in whole or in part upon execution of vendor agreements, payment of deposits, or other financial commitments made by OTC Trips.

Any refunds issued by OTC Trips shall be limited to amounts recovered from third-party vendors, less any non-refundable deposits, administrative costs, processing fees, or expenses incurred by OTC Trips in connection with the trip.

Cancellation requests must be submitted in writing by an authorized representative of the Client organization. OTC Trips will make reasonable efforts to recover refundable amounts from third-party vendors but does not guarantee any refund unless and until such funds are received from the applicable vendor.

4. HEADCOUNT POLICY

The Client acknowledges that pricing, room blocks, transportation, venue arrangements, and other travel services are based upon the estimated group size provided to OTC Trips during the planning process.

The Client shall provide a final confirmed headcount by the deadline specified in the proposal, itinerary, or other written communication from OTC Trips. Changes to the group size after the final headcount deadline may be subject to vendor availability, pricing adjustments, additional fees, or cancellation penalties imposed by third-party vendors.

The Client acknowledges that reductions in group size may not reduce the total amount due under this Agreement if OTC Trips has already entered into contractual commitments on the Client's behalf. Any costs, penalties, or fees resulting from changes to the confirmed headcount shall be the responsibility of the Client.

OTC Trips does not guarantee the availability of additional rooms, transportation capacity, venue space, or other services requested after the final headcount deadline.

5. TRANSPORTATION LOGISTICS

Where transportation services, including commercial flights, charter transportation, shuttle services, ferries, rail travel, or other transportation arrangements are included in the trip, the Client shall provide all required traveler information by the deadlines established by OTC Trips and the applicable transportation providers.

The Client is responsible for ensuring that all traveler names, identification information, travel documents, and other required information are accurate and submitted on time. OTC Trips shall not be responsible for additional costs, penalties, denied boarding, or loss of reservations resulting from inaccurate, incomplete, or late-submitted traveler information.

Transportation schedules, routes, seating assignments, baggage allowances, and other transportation-related services are subject to the policies and operational decisions of the applicable transportation provider. OTC Trips is not responsible for delays, schedule changes, cancellations, mechanical issues, weather-related disruptions, labor disputes, or other events beyond its reasonable control.

Any fees, penalties, or additional costs imposed by transportation providers as a result of changes requested by the Client or its travelers shall be the responsibility of the Client.

6. CONDUCT POLICY

The Client shall be responsible for communicating all trip rules, policies, deadlines, and expectations to its travelers. All travelers are expected to comply with applicable laws and the policies of all hotels, transportation providers, venues, and other third-party vendors utilized during the trip.

OTC Trips reserves the right to remove, restrict, or deny participation in any portion of the trip to any traveler whose conduct is deemed unsafe, disruptive, illegal, abusive, or otherwise detrimental to the operation of the trip or the safety and enjoyment of others. No refund shall be provided for any services missed as a result of such removal or restriction.

The Client shall be responsible for any damages, fines, penalties, cleaning fees, or other charges imposed by third-party vendors as a result of the conduct of its travelers. OTC Trips reserves the right to pass through any such costs to the Client.

OTC Trips shall not be liable for any consequences arising from a traveler's failure to comply with applicable laws, venue policies, transportation requirements, identification requirements, age restrictions, or other vendor-imposed rules and regulations.

7. LIABILITY AND LIMITATIONS

OTC Trips acts solely as a coordinator and intermediary between the Client and third-party service providers, including but not limited to hotels, transportation providers, airlines, venues, tour operators, and other travel suppliers. OTC Trips does not own, operate, manage, or control any third-party service provider and shall not be liable for the acts, omissions, negligence, errors, service interruptions, schedule changes, cancellations, delays, or other actions of such providers.

The Client acknowledges that travel involves inherent risks, including but not limited to accidents, illness, injury, death, property damage, theft, transportation delays, weather-related disruptions, recreational activities, nightlife activities, excursions, and other unforeseen events. Participation in travel and trip-related activities is voluntary and undertaken at each traveler's own risk.

OTC Trips shall not be liable for any injury, illness, death, loss, damage, expense, or claim arising from the actions, conduct, negligence, recklessness, intoxication, or failure to exercise reasonable care by the Client or any traveler participating in the trip.

OTC Trips shall not be liable for any indirect, incidental, consequential, special, punitive, or exemplary damages arising out of or relating to this Agreement or the trip.

In no event shall OTC Trips' total liability arising out of or relating to this Agreement exceed the total amount actually paid by the Client directly to OTC Trips for the specific trip giving rise to the claim.

The Client agrees to indemnify, defend, and hold harmless OTC Trips, its owners, officers, employees, contractors, and representatives from and against any claims, damages, liabilities, losses, costs, or expenses, including reasonable attorneys' fees, arising out of or related to the actions, conduct, negligence, or misconduct of the Client or its travelers.

8. FORCE MAJEURE

OTC Trips shall not be liable for any delay, disruption, cancellation, modification, or failure to perform its obligations under this Agreement resulting from events beyond its reasonable control, including but not limited to acts of God, natural disasters, severe weather, hurricanes, floods, fires, pandemics, epidemics, government actions, travel restrictions, labor disputes, transportation disruptions, acts of terrorism, civil unrest, or other unforeseen circumstances.

In the event of a force majeure occurrence, OTC Trips shall make reasonable efforts to assist the Client in rescheduling services, obtaining credits, or recovering refundable amounts from third-party vendors. However, OTC Trips does not guarantee refunds, credits, or alternative arrangements, as such matters are subject to the policies and decisions of the applicable third-party vendors.

Any refunds, credits, or reimbursements resulting from a force majeure event shall be limited to amounts actually recovered from third-party vendors, less any non-refundable costs, fees, or expenses incurred by OTC Trips.

9. ENTIRE AGREEMENT

This Agreement, together with any proposal, invoice, itinerary, addendum, or other written document provided by OTC Trips and accepted by the Client, constitutes the entire agreement between the parties with respect to the subject matter hereof and supersedes all prior negotiations, discussions, representations, and understandings, whether written or oral.

No modification, amendment, or waiver of any provision of this Agreement shall be effective unless made in writing and signed by both parties.

If any provision of this Agreement is determined to be invalid or unenforceable, the remaining provisions shall remain in full force and effect.

The failure of either party to enforce any provision of this Agreement shall not be construed as a waiver of that provision or any other provision of this Agreement.

10. ELECTRONIC SIGNATURES

The parties agree that electronic signatures, digital signatures, and electronically transmitted copies of this Agreement shall be deemed original signatures and shall be fully binding and enforceable to the fullest extent permitted by law.

11. GOVERNING LAW AND VENUE

This Agreement shall be governed by and construed in accordance with the laws of the State of Florida, without regard to its conflict of law principles. Any legal action or proceeding arising out of or relating to this Agreement shall be brought exclusively in the state or federal courts located in Florida, and the parties hereby consent to the jurisdiction of such courts.

12. AUTHORIZED REPRESENTATIVE

The individual executing this Agreement on behalf of the Client represents and warrants that they are authorized to bind the Client organization to the terms of this Agreement. The Client shall remain fully responsible for all obligations arising under this Agreement regardless of any internal organizational approvals, membership changes, leadership transitions, or disputes regarding authority.

13. TRAVELER INFORMATION AND DOCUMENTATION

The Client and its travelers are solely responsible for obtaining and maintaining all required identification, passports, visas, travel authorizations, health documentation, and other documents required for participation in the trip. OTC Trips shall not be responsible for denied boarding, denied entry, missed departures, additional expenses, or other losses resulting from a traveler's failure to possess the required documentation or comply with applicable travel requirements.`;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function HotelImageCarousel({ images, alt }: { images: string[]; alt: string }) {
  const [index, setIndex] = useState(0);
  const validImages = images.filter(Boolean);

  if (validImages.length === 0) {
    return null;
  }

  if (validImages.length === 1) {
    return (
      <div className="relative h-52 overflow-hidden">
        <Image
          src={validImages[0]}
          alt={alt}
          fill
          sizes="(max-width: 1024px) 100vw, 33vw"
          className="object-cover object-bottom transition-transform duration-500 hover:scale-105"
        />
      </div>
    );
  }

  const goPrev = (e: MouseEvent) => {
    e.stopPropagation();
    setIndex((i) => (i - 1 + validImages.length) % validImages.length);
  };
  const goNext = (e: MouseEvent) => {
    e.stopPropagation();
    setIndex((i) => (i + 1) % validImages.length);
  };

  return (
    <div className="relative h-52 overflow-hidden">
      <Image
        src={validImages[index]}
        alt={alt}
        fill
        sizes="(max-width: 1024px) 100vw, 33vw"
        className="object-cover object-bottom"
      />

      <button
        type="button"
        onClick={goPrev}
        aria-label="Previous photo"
        className="absolute left-2 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white transition-colors hover:bg-black/60"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </button>
      <button
        type="button"
        onClick={goNext}
        aria-label="Next photo"
        className="absolute right-2 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white transition-colors hover:bg-black/60"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </button>

      <div className="absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5">
        {validImages.map((img, i) => (
          <span
            key={img + i}
            className={`h-1.5 w-1.5 rounded-full transition-all ${
              i === index ? "bg-white" : "bg-white/50"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

function Check({ white = false, size = 14 }: { white?: boolean; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={white ? "white" : "#4D8397"}
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function VenuePackagePrice({ pkg, uniform = false }: { pkg: VenuePackage; uniform?: boolean }) {
  if (pkg.displayPrice) {
    if (uniform) {
      return <p className="font-heading text-3xl font-bold text-ink">{pkg.displayPrice}</p>;
    }
    const [main, ...rest] = pkg.displayPrice.trim().split(" ");
    const suffix = rest.join(" ");
    return (
      <p className="font-heading text-3xl font-bold text-ink">
        {main}
        {suffix && <span className="ml-0.5 text-base font-normal text-ink/50">{suffix}</span>}
      </p>
    );
  }
  return (
    <p className="font-heading text-3xl font-bold text-ink">
      {fmt(pkg.pricePerPerson)}
      <span className="ml-0.5 text-base font-normal text-ink/50">/person</span>
    </p>
  );
}

const SKI_PRICE_PER_PERSON = 100;
const SKI_MIN_ATTENDEES = 20;
const MADDHATTER_ATTENDEES = 120;
// kalsu: JW Marriott Houston Downtown card shows a flat total and a room breakdown
const KALSU_JW_HOTEL_NAME = "JW Marriott Houston Downtown";
const KALSU_JW_TOTAL_COST = 27000;
const KALSU_JW_ROOM_DETAILS = ["5 Single Room: $320 per person", "35 Double Room: $170 per person"];
const KALSU_JW_ROOM_RATES = [{ label: "Single Room", pricePerPerson: 320 }, { label: "Double Room", pricePerPerson: 170 }];

const fmt = (n: number) =>
  n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ProposalPage() {
  const params = useParams();
  const slug = params.slug as string;

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [proposal, setProposal] = useState<ProposalDB | null>(null);
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [venuePackages, setVenuePackages] = useState<VenuePackage[]>([]);
  const [selectedPackage, setSelectedPackage] = useState<number | null>(null);
  const [selectedPackages, setSelectedPackages] = useState<number[]>([]);
  const [skiHeadcount, setSkiHeadcount] = useState("");
  const [pkgOption, setPkgOption] = useState<Record<number, number>>({});
  const [menuQty, setMenuQty] = useState<Record<number, number[]>>({});
  const [existingSignature, setExistingSignature] = useState<{ full_name: string; signed_at: string } | null>(null);

  const [destinationPackages, setDestinationPackages] = useState<DestinationPackage[]>([]);
  const [selectedDestination, setSelectedDestination] = useState<number | null>(null);
  const [destHotelChoice, setDestHotelChoice] = useState<Record<number, number>>({});

  const [selectedHotel, setSelectedHotel] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState<number | null>(null);
  const [selectedCruise, setSelectedCruise] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [fullName, setFullName] = useState("");
  const [signature, setSignature] = useState("");
  const [todayStr, setTodayStr] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    setTodayStr(
      new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
    );
  }, []);

  useEffect(() => {
    if (!slug) return;
    async function fetchData() {
      setLoading(true);

      const { data: proposalData, error: proposalError } = await supabase
        .from("proposals")
        .select("*")
        .eq("slug", slug)
        .single();

      if (proposalError || !proposalData) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      setProposal(proposalData);

      const { data: sigRow } = await supabase
        .from("signatures")
        .select("full_name, signed_at")
        .eq("proposal_id", proposalData.id)
        .order("signed_at", { ascending: true })
        .limit(1)
        .maybeSingle();

      if (sigRow) {
        setExistingSignature(sigRow);
        setLoading(false);
        return;
      }

      const { data: hotelRows } = await supabase
        .from("hotels")
        .select("*")
        .eq("proposal_id", proposalData.id)
        .order("created_at", { ascending: true });

      const built: Hotel[] = [];
      for (const h of hotelRows ?? []) {
        const { data: dateRows } = await supabase
          .from("hotel_dates")
          .select("*")
          .eq("hotel_id", h.id)
          .order("created_at", { ascending: true });

        const { data: imageRows } = await supabase
          .from("hotel_images")
          .select("*")
          .eq("hotel_id", h.id)
          .order("display_order", { ascending: true });
        const images = imageRows && imageRows.length > 0
          ? imageRows.map((img) => img.image_url)
          : [h.image_url];

        const parseDateRange = (range: string) => {
          const m = range.match(/^([A-Za-z]+ \d+)[^,]+,\s*(\d{4})/);
          if (!m) return 0;
          return new Date(`${m[1]}, ${m[2]}`).getTime();
        };

        const busPerPerson = h.bus_cost_per_person != null ? h.bus_cost_per_person : (proposalData.bus_cost_per_person ?? 0);
        const cadConversion = proposalData.currency === "CAD" ? 0.73 : 1;
        const dates: DateOption[] = (dateRows ?? [])
          .map((d) => {
            const pricePerPerson = d.override_price_per_person != null
              ? d.override_price_per_person
              : (() => {
                  const hotelTotal =
                    Math.round(
                      d.nightly_rate *
                        cadConversion *
                        (1 + proposalData.tax_rate) *
                        proposalData.nights *
                        proposalData.rooms *
                        100
                    ) / 100;
                  return Math.round((hotelTotal / proposalData.group_size + 20) * 100) / 100;
                })();
            const totalCost =
              Math.round(
                (pricePerPerson + busPerPerson) * proposalData.group_size * 100
              ) / 100;
            return {
              short: shortDateLabel(d.date_range),
              range: d.date_range,
              nights: proposalData.nights,
              note: d.note ?? "",
              pricePerPerson,
              totalCost,
            };
          })
          .sort((a, b) => parseDateRange(a.range) - parseDateRange(b.range));

        built.push({
          id: h.id,
          name: h.name,
          destination: CITY_TO_DESTINATION[h.city] ?? h.city,
          city: h.city,
          image: h.image_url,
          images,
          stars: h.stars,
          address: h.address,
          distance: h.distance,
          busPerPerson,
          dates,
          inclusions: h.hotel_inclusions,
          sections: Array.isArray(h.sections) ? h.sections : [],
          priceDisplay: h.price_display === "total" ? "total" : "per_person",
          clientSchedule: Array.isArray(h.client_schedule) ? h.client_schedule : [],
          busClientSchedule: Array.isArray(h.bus_client_schedule) ? h.bus_client_schedule : [],
        });
      }

      setHotels(built);

      if (built.length === 1 && built[0].dates.length === 1) {
        setSelectedHotel(0);
        setSelectedDate(0);
      }

      if (proposalData.proposal_type === "hybrid") {
        const { data: pkgRows } = await supabase
          .from("venue_packages")
          .select("*")
          .eq("proposal_id", proposalData.id)
          .order("created_at", { ascending: true });
        // kansaspike: drop " - May 1st" from Whiskey River Saloon labels
        const cleanLabel = (t: string) =>
          slug === "kansaspike" && typeof t === "string" ? t.replace(/\s*-\s*May 1st/gi, "") : t;
        const builtPackages = (pkgRows ?? []).map((p) => ({
          id: p.id,
          name: cleanLabel(p.name),
          inclusions: p.inclusions,
          pricePerPerson: p.price_per_person,
          isIncluded: p.is_included ?? false,
          displayPrice: p.display_price,
          durationOptions:
            proposalData.version === 2 && p.design === "options" && Array.isArray(p.options) && p.options.length > 0
              ? (p.options as { label: string; detail?: string; price: number }[]).map((o) => ({
                label: o.label,
                detail: o.detail || undefined,
                pricePerPerson: Number(o.price),
              }))
              : Array.isArray(p.duration_options)
                ? (p.duration_options as { label: string; price_per_person: number }[]).map((o) => ({
                  label: o.label,
                  pricePerPerson: Number(o.price_per_person),
                }))
                : null,
          address: p.address ?? "",
          imageUrl: p.image_url ?? "",
          design: (p.design ?? "basic") as VenuePackage["design"],
          sections: Array.isArray(p.sections) ? p.sections : [],
          menu: p.design === "menu" && p.menu ? (p.menu as VenueMenu) : null,
          priceDisplay: (p.price_display === "total" ? "total" : "per_person") as VenuePackage["priceDisplay"],
          clientSchedule: Array.isArray(p.client_schedule)
            ? (p.client_schedule as SchedulePayment[]).map((s) => ({ ...s, label: cleanLabel(s.label) }))
            : [],
        }));
        setVenuePackages(builtPackages);
        const initialQty: Record<number, number[]> = {};
        builtPackages.forEach((p, i) => {
          if (p.menu) initialQty[i] = p.menu.items.map((it) => it.qty || 0);
        });
        setMenuQty(initialQty);

        if (slug === "boisepike") {
          const selectableIdx = builtPackages
            .map((p, i) => ({ p, i }))
            .filter(({ p }) => !p.isIncluded);
          if (selectableIdx.length === 1) {
            setSelectedPackage(selectableIdx[0].i);
          }
        }
      } else if (proposalData.proposal_type === "destination") {
        const { data: destRows } = await supabase
          .from("destination_packages")
          .select("*")
          .eq("proposal_id", proposalData.id)
          .order("display_order", { ascending: true })
          .order("created_at", { ascending: true });

        const groups: DestinationPackage[] = [];
        const cityIndex = new Map<string, number>();
        for (const r of destRows ?? []) {
          const hotel: DestinationHotel = {
            id: r.id,
            name: r.hotel_name,
            address: r.hotel_address,
            stars: r.hotel_stars ?? 4,
            distance: r.hotel_distance,
            imageUrl: r.hotel_image_url,
            perPerson: r.hotel_per_person,
            dateRange: r.hotel_date_range,
          };
          const existingIdx = cityIndex.get(r.city);
          if (existingIdx !== undefined) {
            groups[existingIdx].hotels.push(hotel);
          } else {
            cityIndex.set(r.city, groups.length);
            groups.push({
              city: r.city,
              hotels: [hotel],
              venueName: r.venue_name,
              venueAddress: r.venue_address,
              venuePerPerson: r.venue_per_person,
              venueInclusions: r.venue_inclusions,
            });
          }
        }
        setDestinationPackages(groups);
      }

      setLoading(false);
    }
    fetchData();
  }, [slug]);

  function selectHotel(idx: number) {
    if (selectedHotel !== idx) {
      setSelectedHotel(idx);
      setSelectedDate(null);
    }
    setSelectedCruise(false);
  }

  function selectDate(hotelIdx: number, dateIdx: number) {
    if (selectedHotel !== hotelIdx) setSelectedHotel(hotelIdx);
    setSelectedDate(dateIdx);
    setSelectedCruise(false);
  }

  function selectCruise() {
    setSelectedCruise(true);
    setSelectedHotel(null);
    setSelectedDate(null);
  }

  function chooseDestHotel(destIdx: number, hotelIdx: number) {
    setDestHotelChoice((prev) => ({ ...prev, [destIdx]: hotelIdx }));
  }

  function selectDestination(destIdx: number) {
    const pkg = destinationPackages[destIdx];
    if (!pkg) return;
    if (pkg.hotels.length > 1 && destHotelChoice[destIdx] == null) return;
    if (pkg.hotels.length === 1 && destHotelChoice[destIdx] == null) {
      setDestHotelChoice((prev) => ({ ...prev, [destIdx]: 0 }));
    }
    setSelectedDestination(destIdx);
  }

  async function handleConfirm() {
    if (!canConfirm || !proposal) return;

    const signedAt = new Date().toISOString();
    const isFixed = proposal.proposal_type === "fixed";
    const isDestinationConfirm = proposal.proposal_type === "destination";

    let signaturePayload: Record<string, unknown>;
    let emailPayload: Record<string, string>;

    if (isFixed) {
      const hotelPP = proposal.hotel_per_person ?? 0;
      const busPP = proposal.fixed_bus_per_person ?? 0;
      const venuePP = proposal.venue_per_person ?? 0;
      const totalPerPerson = hotelPP + busPP + (proposal.venue_per_person != null ? venuePP : 0);
      const totalCostFixed = Math.round(totalPerPerson * proposal.group_size * 100) / 100;
      signaturePayload = {
        proposal_id: proposal.id,
        group_name: proposal.group_name,
        selected_hotel: hotels[0]?.name ?? "N/A",
        selected_dates: "Fixed package",
        hotel_per_person: hotelPP,
        bus_per_person: busPP,
        total_per_person: totalPerPerson,
        total_cost: totalCostFixed,
        full_name: fullName,
        signature: signature,
        signed_at: signedAt,
      };
      emailPayload = {
        groupName: proposal.group_name,
        selectedHotel: hotels[0]?.name ?? "N/A",
        selectedDates: "Fixed package",
        totalPerPerson: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(totalPerPerson),
        totalCost: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(totalCostFixed),
        fullName,
        signedAt: new Date(signedAt).toLocaleString("en-US", { month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }),
      };
    } else if (isHybrid && selectedCruise) {
      const cruisePP = proposal.cruise_price_per_person ?? 0;
      const totalCostCruise = Math.round(cruisePP * proposal.group_size * 100) / 100;
      const cruiseLabel = `${proposal.cruise_name} (${proposal.cruise_ship})`;
      signaturePayload = {
        proposal_id: proposal.id,
        group_name: proposal.group_name,
        selected_hotel: cruiseLabel,
        selected_dates: proposal.cruise_sail_date ?? "N/A",
        hotel_per_person: cruisePP,
        bus_per_person: 0,
        total_per_person: cruisePP,
        total_cost: totalCostCruise,
        full_name: fullName,
        signature: signature,
        signed_at: signedAt,
      };
      emailPayload = {
        groupName: proposal.group_name,
        selectedHotel: cruiseLabel,
        selectedDates: proposal.cruise_sail_date ?? "N/A",
        totalPerPerson: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cruisePP),
        totalCost: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(totalCostCruise),
        fullName,
        signedAt: new Date(signedAt).toLocaleString("en-US", { month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }),
      };
    } else if (isHybrid) {
      if (!hotel || !dateOpt) return;
      if (!venueSelectionSatisfied) return;
      const baseVenuePP = hasFixedHybridVenue ? (proposal.venue_per_person ?? 0) : includedVenuePackagesTotalPP;
      const selectedVenuePP = isMultiPkg ? selectedPkgsTotalPP : (selectedPkg ? selectedPkg.pricePerPerson : 0);
      const venuePP = baseVenuePP + selectedVenuePP;
      const venueLabelParts = [
        ...(hasFixedHybridVenue && proposal.venue_name ? [proposal.venue_name] : []),
        ...includedVenuePackages.map(({ pkg }) => pkg.name),
        ...(isMultiPkg
          ? selectedPkgsList.map((p) => (isSkiPkg(p) ? `${p.name} (${skiCount} skiing)` : p.name))
          : (selectedPkg ? [selectedPkg.name] : [])),
      ];
      const venueLabel = venueLabelParts.length > 0 ? venueLabelParts.join(" + ") : "Venue";
      let totalPerPerson = Math.round((dateOpt.pricePerPerson + hotel.busPerPerson + venuePP) * 100) / 100;
      let totalCostHybrid = Math.round(totalPerPerson * proposal.group_size * 100) / 100;
      if (isKalsu) {
        // kalsu: hotel is a flat total; everything else is per person × group, then spread back across the group
        totalCostHybrid = Math.round((KALSU_JW_TOTAL_COST + (hotel.busPerPerson + venuePP) * proposal.group_size) * 100) / 100;
        totalPerPerson = proposal.group_size > 0 ? Math.round((totalCostHybrid / proposal.group_size) * 100) / 100 : totalPerPerson;
      }
      if (skiExtraTotal > 0) {
        totalCostHybrid = Math.round((totalCostHybrid + skiExtraTotal) * 100) / 100;
        totalPerPerson = proposal.group_size > 0 ? Math.round((totalCostHybrid / proposal.group_size) * 100) / 100 : totalPerPerson;
      }
      signaturePayload = {
        proposal_id: proposal.id,
        group_name: proposal.group_name,
        selected_hotel: hotel.name,
        selected_dates: dateOpt.range,
        hotel_per_person: dateOpt.pricePerPerson,
        bus_per_person: hotel.busPerPerson,
        venue_package: venueLabel,
        venue_package_per_person: venuePP,
        total_per_person: totalPerPerson,
        total_cost: totalCostHybrid,
        full_name: fullName,
        signature: signature,
        signed_at: signedAt,
      };
      emailPayload = {
        groupName: proposal.group_name,
        selectedHotel: hotel.name,
        selectedDates: dateOpt.range,
        venuePackage: venueLabel,
        totalPerPerson: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(totalPerPerson),
        totalCost: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(totalCostHybrid),
        fullName,
        signedAt: new Date(signedAt).toLocaleString("en-US", { month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }),
      };
    } else if (isDestinationConfirm) {
      if (!selectedDestPkg || !selectedDestHotelObj) return;
      const totalPerPerson = Math.round((selectedDestHotelObj.perPerson + selectedDestPkg.venuePerPerson) * 100) / 100;
      const totalCostDest = Math.round(totalPerPerson * proposal.group_size * 100) / 100;
      const hotelLabel = `${selectedDestPkg.city} — ${selectedDestHotelObj.name}`;
      signaturePayload = {
        proposal_id: proposal.id,
        group_name: proposal.group_name,
        selected_hotel: hotelLabel,
        selected_dates: selectedDestPkg.city,
        hotel_per_person: selectedDestHotelObj.perPerson,
        bus_per_person: 0,
        venue_package: selectedDestPkg.venueName,
        venue_package_per_person: selectedDestPkg.venuePerPerson,
        total_per_person: totalPerPerson,
        total_cost: totalCostDest,
        full_name: fullName,
        signature: signature,
        signed_at: signedAt,
      };
      emailPayload = {
        groupName: proposal.group_name,
        selectedHotel: hotelLabel,
        selectedDates: selectedDestPkg.city,
        venuePackage: selectedDestPkg.venueName,
        totalPerPerson: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(totalPerPerson),
        totalCost: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(totalCostDest),
        fullName,
        signedAt: new Date(signedAt).toLocaleString("en-US", { month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }),
      };
    } else {
      if (!hotel || !dateOpt) return;
      const totalPerPerson = dateOpt.pricePerPerson + hotel.busPerPerson + autoIncludedVenuePP;
      const totalCostStandard = Math.round((dateOpt.totalCost + autoIncludedVenuePP * proposal.group_size) * 100) / 100;
      signaturePayload = {
        proposal_id: proposal.id,
        group_name: proposal.group_name,
        selected_hotel: hotel.name,
        selected_dates: dateOpt.range,
        hotel_per_person: dateOpt.pricePerPerson,
        bus_per_person: hotel.busPerPerson,
        total_per_person: totalPerPerson,
        total_cost: totalCostStandard,
        full_name: fullName,
        signature: signature,
        signed_at: signedAt,
      };
      emailPayload = {
        groupName: proposal.group_name,
        selectedHotel: hotel.name,
        selectedDates: dateOpt.range,
        totalPerPerson: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(totalPerPerson),
        totalCost: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(totalCostStandard),
        fullName,
        signedAt: new Date(signedAt).toLocaleString("en-US", { month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }),
      };
    }

    await supabase.from("signatures").insert(signaturePayload);

    console.log("[handleConfirm] calling /api/notify-signature");
    try {
      const res = await fetch("/api/notify-signature", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(emailPayload),
      });
      const data = await res.json();
      console.log("[handleConfirm] notify-signature response:", res.status, data);
    } catch (err) {
      console.error("[handleConfirm] notify-signature fetch error:", err);
    }

    setConfirmed(true);
  }

  const DESTINATIONS = hotels.reduce<string[]>((acc, h) => {
    if (!acc.includes(h.destination)) acc.push(h.destination);
    return acc;
  }, []);

  const isLambdaChiTexas = slug === "lambdachitexas";
  const isBingpike = slug === "bingpike";
  const isBoisepike = slug === "boisepike";
  const isKalsu = slug === "kalsu";
  const isLsuka = slug === "lsuka";
  const isLambdaChiFsu = slug === "lambdachifsu";
  const isPikeFau = slug === "pikefau";
  const isMultiPkg = isKalsu || isLambdaChiFsu || isPikeFau || proposal?.version === 2;  const isDeltaChiSyracuse = slug === "deltachisyracuse";
  const isSigChiWM = slug === "sigchiwm";
  const isV2 = proposal?.version === 2;

  const groupSize = proposal?.group_size ?? 0;
  const hotel = selectedHotel !== null ? hotels[selectedHotel] : null;
  const dateOpt = hotel && selectedDate !== null ? hotel.dates[selectedDate] : null;

  const totalCost = dateOpt ? dateOpt.totalCost : 0;
  const autoIncludedVenuePP = proposal?.venue_name && (proposal.venue_per_person ?? 0) > 0 ? (proposal.venue_per_person as number) : 0;

  const isFixed = proposal?.proposal_type === "fixed";
  const isHybrid = proposal?.proposal_type === "hybrid";
  const isDestination = proposal?.proposal_type === "destination";
  const selectedDestPkg = selectedDestination !== null ? destinationPackages[selectedDestination] : null;
  const selectedDestHotelIdx = selectedDestination !== null ? destHotelChoice[selectedDestination] : undefined;
  const selectedDestHotelObj =
    selectedDestPkg && selectedDestHotelIdx !== undefined ? selectedDestPkg.hotels[selectedDestHotelIdx] ?? null : null;
  // v2 menu packages: totals come from the client's chosen quantities
  const menuTotals = (idx: number) => {
    const pkg = venuePackages[idx];
    if (!pkg?.menu) return null;
    const qty = menuQty[idx] ?? pkg.menu.items.map(() => 0);
    const subtotal = pkg.menu.items.reduce((s, it, i) => s + it.price * (qty[i] ?? 0), 0);
    const tax = (subtotal * pkg.menu.taxPct) / 100;
    const gratuity = (subtotal * pkg.menu.gratuityPct) / 100;
    const fees = (pkg.menu.fees || [])
      .filter((f) => f.label || f.value)
      .map((f) => ({
        label: f.type === "percent" ? `${f.label || "Fee"} (${f.value}%)` : f.label || "Fee",
        amount: subtotal > 0 ? (f.type === "percent" ? (subtotal * f.value) / 100 : f.value) : 0,
      }));
    const total = Math.round((subtotal + tax + gratuity + fees.reduce((s, f) => s + f.amount, 0)) * 100) / 100;
    const count = qty.reduce((a, b) => a + b, 0);
    return { qty, subtotal, tax, gratuity, fees, total, count, minMet: subtotal >= (pkg.menu.minSpend || 0) };
  };
  const menuOk = (idx: number) => {
    const t = isV2 ? menuTotals(idx) : null;
    return !t || (t.count > 0 && t.minMet);
  };
  // Packages with durationOptions are priced and labeled by the chosen option
  const withChosenOption = (idx: number): VenuePackage | null => {
    const pkg = venuePackages[idx];
    if (!pkg) return null;
    if (isV2 && pkg.menu) {
      const t = menuTotals(idx);
      const picked = pkg.menu.items
        .map((it, i) => (t && (t.qty[i] ?? 0) > 0 ? `${t.qty[i]}× ${it.name}` : null))
        .filter(Boolean)
        .join(", ");
      return {
        ...pkg,
        name: picked ? `${pkg.name} (${picked})` : pkg.name,
        pricePerPerson: t && groupSize > 0 ? t.total / groupSize : 0,
      };
    }
    const opt = pkg.durationOptions?.[pkgOption[idx] ?? 0];
    return opt ? { ...pkg, name: `${pkg.name} (${opt.label})`, pricePerPerson: opt.pricePerPerson } : pkg;
  };
  const selectedPkg = selectedPackage !== null ? withChosenOption(selectedPackage) : null;
  const selectedPkgsList = isMultiPkg
    ? selectedPackages.map(withChosenOption).filter((p): p is VenuePackage => !!p)
    : [];
  // pikefau: ski package is priced by ski headcount × $100 rather than per person for the whole group
  const isSkiPkg = (pkg: VenuePackage) => isPikeFau && pkg.name === "Sommet Saint Sauveur Resort - December 20th";
  const skiCount = Math.max(0, Math.floor(Number(skiHeadcount) || 0));
  const skiTotal = skiCount * SKI_PRICE_PER_PERSON;
  const skiSelected = selectedPkgsList.some(isSkiPkg);
  const skiExtraTotal = skiSelected ? skiTotal : 0;
  const skiBelowMin = skiHeadcount.trim() !== "" && skiCount < SKI_MIN_ATTENDEES;
  // kalsu: a flat display_price like "$1,300 Total" is spread across the group instead of using price_per_person
  const pkgPerPerson = (p: VenuePackage) => {
    if (isKalsu && p.displayPrice && groupSize > 0) {
      const match = p.displayPrice.match(/\d[\d,]*(?:\.\d+)?/);
      const flatTotal = match ? Number(match[0].replace(/,/g, "")) : NaN;
      if (flatTotal > 0) return flatTotal / groupSize;
    }
    return p.pricePerPerson;
  };
  const selectedPkgsTotalPP = selectedPkgsList.reduce((sum, p) => (isSkiPkg(p) ? sum : sum + pkgPerPerson(p)), 0);
  const isPkgSelected = (idx: number) => (isMultiPkg ? selectedPackages.includes(idx) : selectedPackage === idx);
  // lambdachifsu: one Bourbon Heat open bar package + one April 10th dinner package
  const lambdaPkgGroup = (pkg: VenuePackage | undefined) => (pkg?.name.includes("April 10") ? "dinner" : "bar");
  const togglePackage = (idx: number) => {
    if (isLambdaChiFsu) {
      const group = lambdaPkgGroup(venuePackages[idx]);
      setSelectedPackages((prev) =>
        prev.includes(idx)
          ? prev.filter((i) => i !== idx)
          : [...prev.filter((i) => lambdaPkgGroup(venuePackages[i]) !== group), idx]
      );
    } else if (isMultiPkg) {
      setSelectedPackages((prev) => (prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]));
    } else {
      setSelectedPackage(idx);
    }
  };
  // Split pill: clicking a half selects the package with that option; clicking the active half deselects it
  const choosePackageOption = (idx: number, optIdx: number) => {
    const selected = isPkgSelected(idx);
    if (selected && (pkgOption[idx] ?? 0) === optIdx) {
      if (isMultiPkg) togglePackage(idx);
      else setSelectedPackage(null);
      return;
    }
    setPkgOption((prev) => ({ ...prev, [idx]: optIdx }));
    if (!selected) togglePackage(idx);
  };
  const showVenuePackages = !hotel || !proposal?.venue_city || hotel.city === proposal.venue_city;
  const hasFixedHybridVenue = isHybrid && venuePackages.length === 0 && proposal?.venue_per_person != null;
  const includedVenuePackages = venuePackages
    .map((p, i) => ({ pkg: p, idx: i }))
    .filter(({ pkg }) => pkg.isIncluded);
  const selectableVenuePackages = venuePackages
    .map((p, i) => ({ pkg: p, idx: i }))
    .filter(({ pkg }) => !pkg.isIncluded);
  const hasSelectableVenuePackages = selectableVenuePackages.length > 0;
  const includedVenuePackagesTotalPP = includedVenuePackages.reduce((sum, { pkg }) => sum + pkg.pricePerPerson, 0);
  const venueSelectionSatisfied =
    hasFixedHybridVenue ||
    !hasSelectableVenuePackages ||
    (isLambdaChiFsu
      ? selectedPkgsList.filter((p) => lambdaPkgGroup(p) === "bar").length === 1 &&
        selectedPkgsList.filter((p) => lambdaPkgGroup(p) === "dinner").length === 1
      : isMultiPkg
        ? selectedPackages.length > 0 && selectedPackages.every(menuOk) && (!skiSelected || skiCount >= SKI_MIN_ATTENDEES)
        : selectedPackage !== null && menuOk(selectedPackage));
  const canConfirm = isFixed
    ? agreed
    : isHybrid
      ? selectedCruise
        ? agreed
        : selectedHotel !== null && selectedDate !== null && venueSelectionSatisfied && agreed
      : isDestination
        ? selectedDestination !== null && selectedDestHotelObj !== null && agreed
        : selectedHotel !== null && selectedDate !== null && agreed;

  const fixedHotelPP = proposal?.hotel_per_person ?? 0;
  const fixedBusPP = proposal?.fixed_bus_per_person ?? 0;
  const fixedVenuePP = proposal?.venue_per_person ?? 0;
  const fixedTotalPP = fixedHotelPP + fixedBusPP + (proposal?.venue_per_person != null ? fixedVenuePP : 0);
  const fixedTotalCost = Math.round(fixedTotalPP * (proposal?.group_size ?? 0) * 100) / 100;

  // v2: payment schedule built from what the client selected
  // "Final Payment" -> "Hotel Final Payment" (no doubling if the name is already there)
  const scheduleLabel = (prefix: string, label: string) => {
    const l = (label || "").trim();
    if (!l) return prefix;
    return l.toLowerCase().startsWith(prefix.toLowerCase()) ? l : `${prefix} ${l}`;
  };
  const chosenPkgIdxs = isHybrid
    ? [
      ...includedVenuePackages.map(({ idx }) => idx),
      ...(isMultiPkg ? selectedPackages : selectedPackage !== null ? [selectedPackage] : []),
    ]
    : [];
  const v2ScheduleLines = !isV2
    ? []
    : [
      ...(hotel ? hotel.clientSchedule.map((p) => ({ ...p, text: scheduleLabel("Hotel", p.label) })) : []),
      ...(hotel && hotel.busPerPerson > 0
        ? hotel.busClientSchedule.map((p) => ({ ...p, text: scheduleLabel("Charter Bus", p.label) }))
        : []),
      ...chosenPkgIdxs.flatMap((idx) => {
        const pkg = venuePackages[idx];
        return pkg ? pkg.clientSchedule.map((p) => ({ ...p, text: scheduleLabel(pkg.name, p.label) })) : [];
      }),
    ].filter((p) => p.label || p.amount);
  const v2ScheduleDates = Array.from(new Set(v2ScheduleLines.map((p) => p.date))).sort((a, b) =>    a === b ? 0 : a === "" ? -1 : b === "" ? 1 : a.localeCompare(b)
  );
  const v2HasSchedule =
    isV2 &&
    (hotels.some((h) => h.clientSchedule.length > 0 || h.busClientSchedule.length > 0) ||
      venuePackages.some((p) => p.clientSchedule.length > 0));
  const fmtLongDate = (d: string) => {
    if (!d) return "Upon Signing";
    const [y, m, day] = d.split("-").map(Number);
    return new Date(y, m - 1, day).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  };
  // ── Loading ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-night">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-white" />
      </div>
    );
  }

  // ── Not found ──────────────────────────────────────────────────────────────
  if (notFound || !proposal) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-night px-5 text-center">
        <h1 className="font-heading text-4xl font-bold text-white">Proposal not found</h1>
        <p className="mt-4 text-cream/60">This proposal link may have expired or doesn&apos;t exist.</p>
        <Link href="https://otctrips.com" className="mt-8 text-brand-light underline underline-offset-4">
          Return to OTC Trips
        </Link>
      </div>
    );
  }

  // ── Already signed ────────────────────────────────────────────────────────
  if (existingSignature) {
    const signedDate = new Date(existingSignature.signed_at).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-night px-5 text-center">
        <div className="max-w-lg">
          <div className="mx-auto mb-8 flex h-24 w-24 items-center justify-center rounded-full bg-white/10">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
          <h1 className="font-heading text-4xl font-bold text-white sm:text-5xl">
            This proposal has already been signed.
          </h1>
          <p className="mt-5 text-lg text-cream/60">
            Signed by <span className="font-semibold text-cream">{existingSignature.full_name}</span> on {signedDate}.
          </p>
          <p className="mt-4 text-sm text-cream/40">
            Questions? Reach out to us directly.
          </p>
          <a
            href="https://otctrips.com"
            className="mt-8 inline-block text-brand-light underline underline-offset-4"
          >
            Return to OTC Trips
          </a>
        </div>
      </div>
    );
  }

  // ── Success state ──────────────────────────────────────────────────────────
  if (confirmed) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-night px-5 text-center">
        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 22 }}
          className="max-w-lg"
        >
          <div className="mx-auto mb-8 flex h-24 w-24 items-center justify-center rounded-full bg-brand/20">
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#4D8397" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
          <h1 className="font-heading text-4xl font-bold text-white sm:text-5xl">
            Your trip is confirmed.
          </h1>
          <p className="mt-5 text-xl leading-relaxed text-cream/70">
            We&apos;ll be in touch within 24 hours with next steps and your
            individual payment links.
          </p>
          <p className="mt-4 text-sm text-cream/40">Questions? Text or call us any time.</p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <AppAnnouncementPopup />

      {/* ════════════════════════ HERO ════════════════════════════════════════ */}
      <section className="relative overflow-hidden bg-night">
        <Image
          src="https://images.unsplash.com/photo-1514924013411-cbf25faa35bb?q=80&w=2000&auto=format&fit=crop"
          alt="Nashville skyline at night"
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-night/50 via-night/50 to-night" />

        <div className="relative px-5 pb-20 pt-10 sm:px-8">
          <div className="mx-auto max-w-site">
            <Link href="https://otctrips.com" className="font-heading text-2xl font-bold tracking-wide text-white">
              OTC <span className="text-brand-light">TRIPS</span>
            </Link>

            <div className="mt-16 text-center sm:mt-24">
              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="eyebrow-light"
              >
                Private Proposal
              </motion.p>
              <motion.h1
                initial={{ opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.75, delay: 0.1 }}
                className="mt-4 font-heading text-5xl font-bold leading-tight text-white sm:text-6xl lg:text-7xl"
              >
                Your Trip Proposal
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.22 }}
                className="mt-5 text-xl text-cream/65"
              >
                Built exclusively for{" "}
                <span className="font-semibold text-cream">{proposal.group_name}</span>
              </motion.p>

              {/* Details bar */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.38 }}
                className="mt-10 inline-flex flex-wrap items-center justify-center gap-3 rounded-full border border-cream/15 bg-white/5 px-6 py-3 text-sm backdrop-blur-sm"
              >
                <span className="font-medium text-cream/85">{proposal.destination}</span>
                <span className="text-cream/30">·</span>
                <span className="font-medium text-cream/85">{proposal.group_size} People</span>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════ HOTELS ══════════════════════════════════════ */}
      <section className="bg-cream px-5 py-24 sm:px-8">
        <div className="mx-auto max-w-site">
          {isFixed ? (
            /* ── Fixed proposal: hotel + venue side by side ── */
            <div>
              <div className="text-center">
                <p className="eyebrow">What&apos;s Included</p>
                <h2 className="mt-3 font-heading text-4xl font-bold text-ink sm:text-5xl">
                  Your Trip Package
                </h2>
              </div>
              <div className="mt-14 grid gap-8 sm:grid-cols-2">
                {/* Hotel card */}
                {hotels[0] && (
                  <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-ink/8 shadow-sm">
                    {hotels[0].image && (
                      <div className="relative h-52 overflow-hidden">
                        <Image
                          src={hotels[0].image}
                          alt={hotels[0].name}
                          fill
                          sizes="(max-width: 1024px) 100vw, 50vw"
                          className="object-cover object-bottom"
                        />
                      </div>
                    )}
                    <div className="flex flex-col px-6 pb-6 pt-4">
                      <h3 className="font-heading text-xl font-bold text-ink">{hotels[0].name}</h3>
                      <div className="flex h-[52px] flex-col justify-start gap-1 mt-1">
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-1.5">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="#4D8397" stroke="#4D8397" strokeWidth="1.5">
                              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                            </svg>
                            <span className="text-sm font-semibold text-ink">4 Stars</span>
                          </div>
                          <span className="text-ink/25">·</span>
                          <span className="text-sm text-ink/60">{hotels[0].distance}</span>
                        </div>
                        <p className="text-sm text-ink/50">{hotels[0].address}</p>
                      </div>
                      {hotels[0].inclusions && (
                        <div className="mt-3 border-t border-ink/10 pt-3">
                          <p className="text-xs font-semibold uppercase tracking-widest text-ink/40 mb-1.5">{isSigChiWM || isPikeFau ? "Room Details" : isDeltaChiSyracuse ? "Room Types" : "Dining & Drinks"}</p>
                          <ul className="space-y-1.5">
                            {hotels[0].inclusions.split(",").map((item) => (
                              <li key={item.trim()} className="flex items-center gap-2 text-sm text-ink/70">
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#4D8397" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                                  <polyline points="20 6 9 17 4 12" />
                                </svg>
                                {item.trim()}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      <div className="mt-3 border-t border-ink/10" />
                      <ul className="mt-2 space-y-1">
                        <li className="flex items-center gap-2 text-sm text-ink/70">
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#4D8397" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><polyline points="20 6 9 17 4 12" /></svg>
                          {proposal.nights} Night Stay
                        </li>
                        {proposal.event_date && (
                          <li className="flex items-center gap-2 text-sm text-ink/70">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#4D8397" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><polyline points="20 6 9 17 4 12" /></svg>
                            {proposal.event_date}
                          </li>
                        )}
                      </ul>
                      <div className="mt-3 border-t border-ink/10 pt-3">
                        <p className="text-xs font-semibold uppercase tracking-widest text-ink/40 mb-1">Hotel Cost</p>
                        <p className="font-heading text-3xl font-bold text-ink">
                          {fmt(proposal.hotel_per_person ?? 0)}
                          <span className="ml-0.5 text-base font-normal text-ink/50">/person</span>
                        </p>
                      </div>
                    </div>
                  </div>
                )}
                {/* Venue card */}
                {proposal.venue_name && (
                  <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-ink/8 shadow-sm">
                    {proposal.venue_image_url && (
                      <div className="relative h-52 overflow-hidden">
                        <Image
                          src={proposal.venue_image_url}
                          alt={proposal.venue_name}
                          fill
                          sizes="(max-width: 1024px) 100vw, 50vw"
                          className="object-cover object-center"
                        />
                      </div>
                    )}
                    <div className="flex flex-col px-6 pb-6 pt-4">
                      <h3 className="font-heading text-xl font-bold text-ink">{proposal.venue_name}</h3>
                      {(proposal.venue_stars || proposal.venue_distance) && (
                        <div className="flex items-center gap-3 mt-1">
                          {proposal.venue_stars && (
                            <div className="flex items-center gap-1.5">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="#4D8397" stroke="#4D8397" strokeWidth="1.5">
                                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                              </svg>
                              <span className="text-sm font-semibold text-ink">{proposal.venue_stars} Stars</span>
                            </div>
                          )}
                          {proposal.venue_stars && proposal.venue_distance && <span className="text-ink/25">·</span>}
                          {proposal.venue_distance && (
                            <span className="text-sm text-ink/60">{proposal.venue_distance}</span>
                          )}
                        </div>
                      )}
                      {proposal.venue_address && (
                        <p className="mt-1 text-sm text-ink/50">{proposal.venue_address}</p>
                      )}
                      {proposal.venue_inclusions && (
                        <ul className="mt-3 space-y-1.5 border-t border-ink/10 pt-3">
                          {proposal.venue_inclusions.split(",").map((item) => (
                            <li key={item.trim()} className="flex items-center gap-2 text-sm text-ink/70" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#4D8397" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                                <polyline points="20 6 9 17 4 12" />
                              </svg>
                              {item.trim()}
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="mt-3 border-t border-ink/10 pt-3">
                        <p className="text-xs font-semibold uppercase tracking-widest text-ink/40 mb-1">Venue Cost</p>
                        <p className="font-heading text-3xl font-bold text-ink">
                          {fmt(proposal.venue_per_person ?? 0)}
                          <span className="ml-0.5 text-base font-normal text-ink/50">/person</span>
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : isDestination ? (
            /* ── Destination proposal: list of selectable destination packages ── */
            <div>
              <div className="text-center">
                <p className="eyebrow">Step 1 of 2</p>
                <h2 className="mt-3 font-heading text-4xl font-bold text-ink sm:text-5xl">
                  Choose Your Destination
                </h2>
                <p className="mt-4 text-lg text-ink/60">
                  Each package includes hotel accommodations and your venue &amp; event. Select the destination that fits your group.
                </p>
              </div>

              <div className="mt-14 flex flex-col gap-10">
                {destinationPackages.map((pkg, di) => {
                  const isSelected = selectedDestination === di;
                  const chosenHotelIdx = destHotelChoice[di] ?? null;
                  const needsHotelChoice = pkg.hotels.length > 1 && chosenHotelIdx === null;

                  return (
                    <motion.div
                      key={`${pkg.city}-${di}`}
                      initial={{ opacity: 0, y: 32 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: "-60px" }}
                      transition={{ duration: 0.5 }}
                      className={`rounded-2xl p-6 transition-all duration-300 sm:p-8 ${
                        isSelected ? "ring-2 ring-brand bg-brand/5" : "ring-1 ring-ink/8 bg-white/60"
                      }`}
                    >
                      <p className="font-heading text-3xl font-bold text-ink">{pkg.city}</p>

                      {/* Hotel(s) */}
                      <div className={`mt-6 grid gap-6 ${pkg.hotels.length > 1 ? "sm:grid-cols-2" : "sm:grid-cols-1"}`}>
                        {pkg.hotels.map((h, hi) => {
                          const multiHotel = pkg.hotels.length > 1;
                          const hotelActive = multiHotel ? chosenHotelIdx === hi : true;
                          return (
                            <div
                              key={h.id}
                              onClick={multiHotel ? () => chooseDestHotel(di, hi) : undefined}
                              className={`relative flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm transition-all duration-300 ${
                                multiHotel ? "cursor-pointer" : ""
                              } ${
                                multiHotel && hotelActive
                                  ? "ring-2 ring-brand shadow-md"
                                  : "ring-1 ring-ink/8"
                              }`}
                            >
                              {multiHotel && (
                                <AnimatePresence>
                                  {hotelActive && (
                                    <motion.div
                                      initial={{ scale: 0.5, opacity: 0 }}
                                      animate={{ scale: 1, opacity: 1 }}
                                      exit={{ scale: 0.5, opacity: 0 }}
                                      transition={{ type: "spring", stiffness: 300, damping: 20 }}
                                      className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-brand shadow-md"
                                    >
                                      <Check white />
                                    </motion.div>
                                  )}
                                </AnimatePresence>
                              )}

                              <div className="relative h-52 overflow-hidden">
                                {h.imageUrl && (
                                  <Image
                                    src={h.imageUrl}
                                    alt={h.name}
                                    fill
                                    sizes="(max-width: 1024px) 100vw, 50vw"
                                    className="object-cover object-bottom"
                                  />
                                )}
                              </div>

                              <div className="flex flex-1 flex-col px-6 pb-6 pt-4">
                                <h3 className="font-heading text-xl font-bold text-ink">{h.name}</h3>
                                <div className="flex h-[52px] flex-col justify-start gap-1 mt-1">
                                  <div className="flex items-center gap-3">
                                    <div className="flex items-center gap-1.5">
                                      <svg width="14" height="14" viewBox="0 0 24 24" fill="#4D8397" stroke="#4D8397" strokeWidth="1.5">
                                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                                      </svg>
                                      <span className="text-sm font-semibold text-ink">{h.stars} Stars</span>
                                    </div>
                                    {h.distance && (
                                      <>
                                        <span className="text-ink/25">·</span>
                                        <span className="text-sm text-ink/60">{h.distance}</span>
                                      </>
                                    )}
                                  </div>
                                  <p className="text-sm text-ink/50">{h.address}</p>
                                  {h.dateRange && (
                                    <p className="text-sm text-ink/50">{h.dateRange}</p>
                                  )}
                                </div>
                                <div className="mt-3 border-t border-ink/10 pt-3">
                                  <p className="text-xs font-semibold uppercase tracking-widest text-ink/40 mb-1">Hotel Cost</p>
                                  <p className="font-heading text-3xl font-bold text-ink">
                                    {fmt(h.perPerson)}
                                    <span className="ml-0.5 text-base font-normal text-ink/50">/person</span>
                                  </p>
                                </div>
                                {multiHotel && (
                                  <div className="mt-4">
                                    <motion.button
                                      whileTap={{ scale: 0.97 }}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        chooseDestHotel(di, hi);
                                      }}
                                      className={`w-full rounded-full py-3 text-sm font-semibold uppercase tracking-widest transition-all duration-300 ${
                                        hotelActive
                                          ? "bg-brand text-white"
                                          : "border-2 border-brand text-brand hover:bg-brand hover:text-white"
                                      }`}
                                    >
                                      {hotelActive ? "Selected ✓" : "Select This Hotel"}
                                    </motion.button>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Venue card */}
                      <div className="mt-6 flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-ink/8 shadow-sm sm:flex-row">
                        <div className="flex flex-1 flex-col gap-4 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <h3 className="font-heading text-xl font-bold text-ink">{pkg.venueName}</h3>
                            {pkg.venueAddress && (
                              <p className="mt-1 text-sm text-ink/50">{pkg.venueAddress}</p>
                            )}
                            {pkg.venueInclusions && (
                              <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
                                {pkg.venueInclusions.split(",").map((item) => (
                                  <li key={item.trim()} className="flex items-center gap-2 text-sm text-ink/70">
                                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#4D8397" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                                      <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                    {item.trim()}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                          <div className="shrink-0 sm:text-right">
                            <p className="text-xs font-semibold uppercase tracking-widest text-ink/40 mb-1">Venue Cost</p>
                            <p className="font-heading text-3xl font-bold text-ink">
                              {fmt(pkg.venuePerPerson)}
                              <span className="ml-0.5 text-base font-normal text-ink/50">/person</span>
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Select destination button */}
                      <div className="mt-6">
                        <motion.button
                          whileTap={needsHotelChoice ? {} : { scale: 0.98 }}
                          onClick={() => selectDestination(di)}
                          disabled={needsHotelChoice}
                          className={`w-full rounded-full py-4 text-sm font-semibold uppercase tracking-widest transition-all duration-300 ${
                            isSelected
                              ? "bg-brand text-white"
                              : needsHotelChoice
                                ? "cursor-not-allowed border-2 border-ink/15 text-ink/30"
                                : "border-2 border-brand text-brand hover:bg-brand hover:text-white"
                          }`}
                        >
                          {isSelected ? "Selected ✓" : needsHotelChoice ? "Choose a Hotel Above First" : "Select This Destination"}
                        </motion.button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          ) : (
          <div>
          <div className="text-center">
            <p className="eyebrow">{isHybrid ? "Step 1 of 3" : "Step 1 of 2"}</p>
            <h2 className="mt-3 font-heading text-4xl font-bold text-ink sm:text-5xl">
              Choose Your Hotel
            </h2>
            <p className="mt-4 text-lg text-ink/60">
              Options across two destinations, negotiated specifically for your group. Select the hotel that fits and pick your dates.
            </p>
          </div>

          {/* Hotels grouped by destination */}
          <div className="mt-14 flex flex-col gap-14">
            {(isLambdaChiTexas ? [DESTINATIONS.join(" · ")] : DESTINATIONS).map((dest) => {
              const destHotels = isLambdaChiTexas
                ? hotels.map((h, i) => ({ h, i }))
                : hotels.map((h, i) => ({ h, i })).filter(({ h }) => h.destination === dest);

              return (
                <div key={dest} className="flex flex-col gap-6">
                  {/* Destination label */}
                  <div className="flex items-center gap-5">
                    <div className="shrink-0">
                      <p className="eyebrow">{isLambdaChiTexas ? "Destinations" : "Destination"}</p>
                      <h3 className="mt-1 font-heading text-2xl font-bold text-ink">{dest}</h3>
                    </div>
                    <div className="flex-1 border-t border-ink/15" />
                  </div>

                  <div className="grid gap-6 sm:grid-cols-2">
                  {destHotels.map(({ h, i }) => {
                    const hotelActive = selectedHotel === i;
                    const activeDateData =
                      hotelActive && selectedDate !== null ? h.dates[selectedDate] : null;
                    const lowestDate = h.dates.length > 0
                      ? h.dates.reduce((a, b) => (a.pricePerPerson < b.pricePerPerson ? a : b))
                      : null;
                    const displayData = activeDateData ?? lowestDate;
                    const isKalsuJw = isKalsu && h.name.trim() === KALSU_JW_HOTEL_NAME;

                    return (
                      <motion.div
                        key={h.name}
                        initial={{ opacity: 0, y: 32 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, margin: "-60px" }}
                        transition={{ duration: 0.5, delay: (i % 3) * 0.1 }}
                        className={`relative flex flex-1 flex-col overflow-hidden rounded-2xl bg-white shadow-sm transition-all duration-300 ${
                          hotelActive
                            ? "ring-2 ring-brand shadow-xl shadow-brand/15 -translate-y-1"
                            : "ring-1 ring-ink/8 hover:shadow-md hover:-translate-y-0.5"
                        }`}
                      >
                        {/* Selected check badge */}
                        <AnimatePresence>
                          {hotelActive && (
                            <motion.div
                              initial={{ scale: 0.5, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              exit={{ scale: 0.5, opacity: 0 }}
                              transition={{ type: "spring", stiffness: 300, damping: 20 }}
                              className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-brand shadow-md"
                            >
                              <Check white />
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {/* Hotel image */}
                        <HotelImageCarousel images={h.images} alt={h.name} />

                        {/* Card body */}
                        <div className="flex flex-1 flex-col px-6 pb-6 pt-4">

                          {/* Hotel name */}
                          {isLambdaChiTexas && (
                            <p className="eyebrow mb-0.5">{h.destination}</p>
                          )}
                          <div className="flex items-start overflow-hidden mb-1">
                            <h3 className="font-heading text-xl font-bold text-ink">{h.name}</h3>
                          </div>

                          {/* Stars + distance + address */}
                          <div className="flex h-[52px] flex-col justify-start gap-1 overflow-hidden mt-0">
                            <div className="flex items-center gap-3">
                              <div className="flex items-center gap-1.5">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="#4D8397" stroke="#4D8397" strokeWidth="1.5">
                                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                                </svg>
                                <span className="text-sm font-semibold text-ink">{isV2 ? h.stars : 4} Stars</span>
                              </div>
                              <span className="text-ink/25">·</span>
                              <span className="text-sm text-ink/60">{h.distance}</span>
                            </div>
                            <p className="text-sm text-ink/50">{h.address}</p>
                          </div>
                          {isV2 && h.busPerPerson > 0 && (
                            <div className="mt-1 flex items-center gap-1.5">
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-ink/35">
                                <path d="M8 6v6M15 6v6M2 12h19.6M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3" />
                                <circle cx="7" cy="18" r="2" />
                                <path d="M9 18h5" />
                                <circle cx="16" cy="18" r="2" />
                              </svg>
                              <span className="text-sm text-ink/60">Charter Bus: +{fmt(h.busPerPerson)}/person</span>
                            </div>
                          )}
                          {isV2 && h.sections.map((s, si) => (
                            <div key={si} className="mt-2 border-t border-ink/10 pt-2">
                              {s.title && (
                                <p className="text-xs font-semibold uppercase tracking-widest text-ink/40 mb-1.5">{s.title}</p>
                              )}
                              <ul className="space-y-1.5">
                                {s.items.map((item, ii) => (
                                  <li key={ii} className="flex items-center gap-2 text-sm text-ink/70">
                                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#4D8397" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                                      <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                    {item}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ))}
                          {isBingpike && h.dates.length === 1 && (
                            <p className="mt-0.5 text-sm text-ink/50">{h.dates[0].range}</p>
                          )}
                          {!isV2 && h.inclusions && (
                            <div className="mt-2 border-t border-ink/10 pt-2">
                              <p className="text-xs font-semibold uppercase tracking-widest text-ink/40 mb-1.5">{isSigChiWM || isPikeFau ? "Room Details" : isDeltaChiSyracuse ? "Room Types" : "Dining & Drinks"}</p>
                              <ul className="space-y-1.5">
                                {h.inclusions.split(",").map((item) => (
                                  <li key={item.trim()} className="flex items-center gap-2 text-sm text-ink/70">
                                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#4D8397" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                                      <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                    {item.trim()}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {isKalsuJw && (
                            <div className="mt-2 border-t border-ink/10 pt-2">
                              <p className="text-xs font-semibold uppercase tracking-widest text-ink/40 mb-1.5">Room Details</p>
                              <ul className="space-y-1.5">
                                {KALSU_JW_ROOM_DETAILS.map((item) => (
                                  <li key={item} className="flex items-center gap-2 text-sm text-ink/70">
                                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#4D8397" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                                      <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                    {item}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {/* Price */}
                          <div className="flex h-[64px] items-center overflow-hidden border-t border-ink/10 mt-1">
                            {isV2 && h.priceDisplay === "total" ? (
                              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                <span className="text-xs font-semibold uppercase tracking-widest text-ink/40">Total Cost</span>
                                <span className="font-heading text-3xl font-bold text-ink">
                                  {displayData ? fmt(Math.round(displayData.pricePerPerson * groupSize * 100) / 100) : "TBD"}
                                </span>
                              </div>
                            ) : isKalsuJw ? (
                            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                              <span className="text-xs font-semibold uppercase tracking-widest text-ink/40">Total Cost</span>
                              <span className="font-heading text-3xl font-bold text-ink">{fmt(KALSU_JW_TOTAL_COST)}</span>
                            </div>
                            ) : isPikeFau ? (
                            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                              <span className="text-xs font-semibold uppercase tracking-widest text-ink/40">Total Cost</span>
                              <span className="font-heading text-3xl font-bold text-ink">
                                {displayData ? fmt(Math.round(displayData.pricePerPerson * groupSize * 100) / 100) : "TBD"}
                              </span>
                            </div>
                            ) : (
                            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                      {!activeDateData && displayData && (!isV2 || new Set(h.dates.map((d) => d.pricePerPerson)).size > 1) && (
                                <span className="text-xs font-semibold uppercase tracking-widest text-ink/40">Starting At</span>
                              )}
                              <span className="font-heading text-3xl font-bold text-ink">
                                {displayData ? fmt(displayData.pricePerPerson) : "TBD"}
                                <span className="ml-0.5 text-base font-normal text-ink/50">/person</span>
                              </span>
                              {displayData && (
                              <span className="text-sm text-ink/45">
                                (Total: {fmt(isV2 ? Math.round(displayData.pricePerPerson * groupSize * 100) / 100 : displayData.totalCost)})
                              </span>
                              )}
                            </div>
                            )}
                          </div>

                          {/* Bus cost line */}
                          {!isV2 && proposal?.has_bus && (
                          <div className="flex items-center gap-1.5 pb-3">
                            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-ink/35">
                              <path d="M8 6v6M15 6v6M2 12h19.6M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3" />
                              <circle cx="7" cy="18" r="2" />
                              <path d="M9 18h5" />
                              <circle cx="16" cy="18" r="2" />
                            </svg>
                            <span className="text-base text-ink/70">Charter Bus: +{h.busPerPerson > 0 ? fmt(h.busPerPerson) : "TBD"}/person</span>
                          </div>
                          )}

                          {/* Dates */}
                          {!(isBingpike && h.dates.length === 1) && (
                            <div className="min-h-[120px] border-t border-ink/10 pt-4">
                              <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-ink/40">
                                Available Dates
                              </p>
                              <div className="flex flex-wrap gap-2">
                                {h.dates.map((d, di) => {
                                  const dateActive = hotelActive && selectedDate === di;
                                  return (
                                    <motion.button
                                      key={d.short}
                                      whileTap={{ scale: 0.95 }}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        selectDate(i, di);
                                      }}
                                      className={`group relative rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 ${
                                        dateActive
                                          ? "bg-brand text-white shadow-sm shadow-brand/25"
                                          : "bg-ink/5 text-ink/65 hover:bg-brand/10 hover:text-brand"
                                      }`}
                                    >
                                      <span>{d.short}</span>
                                      <span
                                        className={`ml-1.5 text-xs ${
                                          dateActive ? "text-white/70" : "text-ink/35 group-hover:text-brand/60"
                                        }`}
                                      >
                                        · {d.note}
                                      </span>
                                    </motion.button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Select button */}
                          <div className="mt-auto pt-4">
                            <motion.button
                              whileTap={{ scale: 0.97 }}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (isBingpike && h.dates.length === 1) {
                                  selectDate(i, 0);
                                } else {
                                  selectHotel(i);
                                }
                              }}
                              className={`w-full rounded-full py-3 text-sm font-semibold uppercase tracking-widest transition-all duration-300 ${
                                hotelActive
                                  ? "bg-brand text-white"
                                  : "border-2 border-brand text-brand hover:bg-brand hover:text-white"
                              }`}
                            >
                              {hotelActive ? "Selected ✓" : "Select This Hotel"}
                            </motion.button>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Venue packages (hybrid only) */}
          {isHybrid && !selectedCruise && (
            <div className="mt-14">
              <div className="text-center">
                <p className="eyebrow">Step 2 of 3</p>
                <h2 className="mt-3 font-heading text-4xl font-bold text-ink sm:text-5xl">
                  {hasFixedHybridVenue ? "Your Venue & Event" : "Choose Your Venue Package"}
                </h2>
                <p className="mt-4 text-lg text-ink/60">
                  {hasFixedHybridVenue ? "Included as part of your trip." : "Select the package that fits your group."}
                </p>
              </div>
              {showVenuePackages ? (
                hasFixedHybridVenue ? (
                  <div className="mt-10 flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-ink/8 shadow-sm sm:flex-row">
                    {proposal.venue_image_url ? (
                      <div className="relative h-52 shrink-0 overflow-hidden sm:h-auto sm:w-80">
                        <Image
                          src={proposal.venue_image_url}
                          alt={proposal.venue_name ?? "Venue"}
                          fill
                          sizes="(max-width: 640px) 100vw, 320px"
                          className="object-cover object-center"
                        />
                      </div>
                    ) : (
                      <div className="flex h-52 shrink-0 items-center justify-center bg-ink/5 sm:h-auto sm:w-80">
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="text-ink/20">
                          <rect x="3" y="3" width="18" height="18" rx="2" />
                          <circle cx="8.5" cy="8.5" r="1.5" />
                          <polyline points="21 15 16 10 5 21" />
                        </svg>
                      </div>
                    )}
                    <div className="flex flex-1 flex-col px-6 pb-6 pt-4">
                      <h3 className="font-heading text-xl font-bold text-ink">{proposal.venue_name}</h3>
                      <div className="flex h-[52px] flex-col justify-start gap-1 mt-1">
                        {proposal.venue_stars != null && proposal.venue_distance && (
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1.5">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="#4D8397" stroke="#4D8397" strokeWidth="1.5">
                                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                              </svg>
                              <span className="text-sm font-semibold text-ink">{proposal.venue_stars} Stars</span>
                            </div>
                            {proposal.venue_distance && (
                              <>
                                <span className="text-ink/25">·</span>
                                <span className="text-sm text-ink/60">{proposal.venue_distance}</span>
                              </>
                            )}
                          </div>
                        )}
                        {proposal.venue_address && (
                          <p className="text-sm text-ink/50">{proposal.venue_address}</p>
                        )}
                      </div>
                      {proposal.venue_inclusions && (
                        <ul className="mt-3 space-y-1.5 border-t border-ink/10 pt-3">
                          {proposal.venue_inclusions.split(",").map((item) => (
                            <li key={item.trim()} className="flex items-center gap-2 text-sm text-ink/70">
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#4D8397" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                                <polyline points="20 6 9 17 4 12" />
                              </svg>
                              {item.trim()}
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="mt-auto border-t border-ink/10 pt-3">
                        <p className="text-xs font-semibold uppercase tracking-widest text-ink/40 mb-1">Venue Cost</p>
                        <p className="font-heading text-3xl font-bold text-ink">
                          {proposal.venue_per_person !== null ? (
                            <>{fmt(proposal.venue_per_person ?? 0)}<span className="ml-0.5 text-base font-normal text-ink/50">/person</span></>
                          ) : "TBD"}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                <>
                  {!isBoisepike && proposal.venue_name && (
                    <div className="mt-10 flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-ink/8 shadow-sm sm:flex-row">
                      {proposal.venue_image_url ? (
                        <div className="relative h-48 shrink-0 overflow-hidden sm:h-auto sm:w-64">
                          <Image src={proposal.venue_image_url} alt={proposal.venue_name} fill sizes="(max-width: 640px) 100vw, 256px" className="object-cover object-center" />
                        </div>
                      ) : null}
                      <div className="flex flex-col justify-center px-6 py-5">
                        <h3 className="font-heading text-xl font-bold text-ink">{proposal.venue_name}</h3>
                        {proposal.venue_stars != null && proposal.venue_distance && (
                          <div className="mt-1 flex items-center gap-3">
                            <div className="flex items-center gap-1.5">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="#4D8397" stroke="#4D8397" strokeWidth="1.5"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>
                              <span className="text-sm font-semibold text-ink">{proposal.venue_stars} Stars</span>
                            </div>
                            <span className="text-ink/25">·</span>
                            <span className="text-sm text-ink/60">{proposal.venue_distance}</span>
                          </div>
                        )}
                        {proposal.venue_address && (
                          <p className="mt-1 text-sm text-ink/50">{proposal.venue_address}</p>
                        )}
                      </div>
                    </div>
                  )}
                  {isLambdaChiFsu && (
                    <p className="mt-8 text-center text-sm text-ink/60">
                      Select one Bourbon Heat open bar package and one April 10th dinner.
                    </p>
                  )}
                  <div className="mt-8 grid gap-6 sm:grid-cols-2">
                    {selectableVenuePackages.map(({ pkg, idx }) => {
                      const pkgActive = isPkgSelected(idx);
                      return (
                        <motion.div
                          key={pkg.id}
                          initial={{ opacity: 0, y: 32 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true, margin: "-60px" }}
                          transition={{ duration: 0.5 }}
                          onClick={() => togglePackage(idx)}
                          className={`relative flex cursor-pointer flex-col overflow-hidden rounded-2xl bg-white shadow-sm transition-all duration-300 ${
                            pkgActive
                              ? "ring-2 ring-brand shadow-xl shadow-brand/15 -translate-y-1"
                              : "ring-1 ring-ink/8 hover:shadow-md hover:-translate-y-0.5"
                          }`}
                        >
                          <AnimatePresence>
                            {pkgActive && (
                              <motion.div
                                initial={{ scale: 0.5, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.5, opacity: 0 }}
                                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                                className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-brand shadow-md"
                              >
                                <Check white />
                              </motion.div>
                            )}
                          </AnimatePresence>
                          {isV2 && pkg.imageUrl && <HotelImageCarousel images={[pkg.imageUrl]} alt={pkg.name} />}
                          <div className={`flex flex-1 flex-col px-6 pb-6 ${isV2 && pkg.imageUrl ? "pt-4" : "pt-6"}`}>
                            <h3 className="font-heading text-xl font-bold text-ink pr-10">
                              {isBoisepike ? proposal.venue_name : pkg.name}
                            </h3>
                            {isV2 && pkg.address && (
                              <p className="mt-1 text-sm text-ink/50">{pkg.address}</p>
                            )}
                            {isBoisepike && (proposal.venue_stars != null && proposal.venue_distance) && (
                              <div className="mt-1 flex items-center gap-3">
                                <div className="flex items-center gap-1.5">
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="#4D8397" stroke="#4D8397" strokeWidth="1.5"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>
                                  <span className="text-sm font-semibold text-ink">{proposal.venue_stars} Stars</span>
                                </div>
                                <span className="text-ink/25">·</span>
                                <span className="text-sm text-ink/60">{proposal.venue_distance}</span>
                              </div>
                            )}
                            {isBoisepike && proposal.venue_address && (
                              <p className="mt-1 text-sm text-ink/50">{proposal.venue_address}</p>
                            )}
                            {isV2 && pkg.sections.map((s, si) => (
                              <div key={si} className="mt-4 border-t border-ink/10 pt-3">
                                {s.title && (
                                  <p className="text-xs font-semibold uppercase tracking-widest text-ink/40 mb-1.5">{s.title}</p>
                                )}
                                <ul className="space-y-2">
                                  {s.items.map((item, ii) => (
                                    <li key={ii} className="flex items-center gap-2 text-sm text-ink/70">
                                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#4D8397" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                                        <polyline points="20 6 9 17 4 12" />
                                      </svg>
                                      {item}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            ))}
                            {!isV2 && pkg.inclusions && (
                            <ul className={isBoisepike ? "mt-4 space-y-2 border-t border-ink/10 pt-4" : "mt-4 space-y-2"}>
                              {pkg.inclusions.split(",").map((item) => (
                                <li key={item.trim()} className="flex items-center gap-2 text-sm text-ink/70">
                                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#4D8397" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                                    <polyline points="20 6 9 17 4 12" />
                                  </svg>
                                  {item.trim()}
                                </li>
                              ))}
                            </ul>
                            )}
                            {isSkiPkg(pkg) && (
                              <div className="mt-5" onClick={(e) => e.stopPropagation()}>
                                <label htmlFor="ski-headcount" className="block text-xs font-semibold uppercase tracking-widest text-ink/40">
                                  How many people are attending?
                                </label>
                                <input
                                  id="ski-headcount"
                                  type="number"
                                  min={SKI_MIN_ATTENDEES}
                                  step={1}
                                  inputMode="numeric"
                                  value={skiHeadcount}
                                  onChange={(e) => setSkiHeadcount(e.target.value)}
                                  placeholder="20 Minimum"
                                  aria-invalid={skiBelowMin}
                                  aria-describedby={skiBelowMin ? "ski-headcount-error" : undefined}
                                  className={`mt-2 w-full rounded-xl border px-4 py-2.5 text-sm text-ink focus:outline-none focus:ring-1 ${
                                    skiBelowMin ? "border-red-500 focus:border-red-500 focus:ring-red-500" : "border-ink/15 focus:border-brand focus:ring-brand"
                                  }`}
                                />
                                {skiBelowMin && (
                                  <p id="ski-headcount-error" className="mt-2 text-sm font-medium text-red-600">
                                    Minimum 20 people required
                                  </p>
                                )}
                                {skiCount > 0 && (
                                  <p className="mt-2 text-sm text-ink/70">
                                    {skiCount} × {fmt(SKI_PRICE_PER_PERSON)} ={" "}
                                    <span className="font-semibold text-ink">{fmt(skiTotal)}</span> total
                                  </p>
                                )}
                              </div>
                            )}
                            {isPikeFau && (pkg.name === "Maddhatter Bar - December 21st" || pkg.name === "Venue TBD - December 21st") && (
                              <div className="mt-5" onClick={(e) => e.stopPropagation()}>
                                <label htmlFor="maddhatter-headcount" className="block text-xs font-semibold uppercase tracking-widest text-ink/40">
                                  How many people are attending?
                                </label>
                                <input
                                  id="maddhatter-headcount"
                                  type="number"
                                  value={MADDHATTER_ATTENDEES}
                                  readOnly
                                  tabIndex={-1}
                                  className="mt-2 w-full cursor-not-allowed rounded-xl border border-ink/15 bg-ink/5 px-4 py-2.5 text-sm text-ink/70 focus:outline-none"
                                />
                                <p className="mt-2 text-sm text-ink/70">
                                  {MADDHATTER_ATTENDEES} × {fmt(pkg.pricePerPerson)} ={" "}
                                  <span className="font-semibold text-ink">{fmt(Math.round(MADDHATTER_ATTENDEES * pkg.pricePerPerson * 100) / 100)}</span> total
                                </p>
                              </div>
                            )}
                            {isV2 && pkg.menu && (() => {
                              const menu = pkg.menu;
                              const t = menuTotals(idx)!;
                              const setQty = (i: number, q: number) => {
                                setMenuQty((prev) => {
                                  const cur = [...(prev[idx] ?? menu.items.map(() => 0))];
                                  cur[i] = Math.max(0, q);
                                  return { ...prev, [idx]: cur };
                                });
                                if (!pkgActive) togglePackage(idx);
                              };
                              const minLabel = fmt(menu.minSpend).replace(".00", "");
                              return (
                                <div className="mt-4 border-t border-ink/10 pt-4 cursor-default" onClick={(e) => e.stopPropagation()}>
                                  <div className="flex items-center justify-between gap-3">
                                    <p className="text-xs font-semibold uppercase tracking-widest text-ink/40">Menu</p>
                                    {menu.feedsPer > 0 && (
                                      <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
                                        <i className="ti ti-users" aria-hidden="true" /> 1 item feeds {menu.feedsPer}
                                      </span>
                                    )}
                                  </div>

                                  <div className="mt-3 space-y-4">
                                    {menu.items.map((it, i) => (
                                      <div key={i}>
                                        <div className="flex items-center justify-between gap-3">
                                          <p className="text-base font-bold text-ink">{it.name}</p>
                                          <p className="text-base font-bold text-ink">{fmt(it.price * (t.qty[i] ?? 0))}</p>
                                        </div>
                                        <div className="mt-1.5 flex items-center justify-between gap-3">
                                          <p className="text-sm text-ink/50">{fmt(it.price)} / each</p>
                                          <div className="flex items-center rounded-full border border-ink/15">
                                            <button type="button" aria-label={`Fewer ${it.name}`}
                                              onClick={() => setQty(i, (t.qty[i] ?? 0) - 1)}
                                              className="flex h-9 w-9 items-center justify-center text-lg text-brand hover:bg-brand/10 rounded-full">−</button>
                                            <span className="w-7 text-center text-base font-bold text-ink">{t.qty[i] ?? 0}</span>
                                            <button type="button" aria-label={`More ${it.name}`}
                                              onClick={() => setQty(i, (t.qty[i] ?? 0) + 1)}
                                              className="flex h-9 w-9 items-center justify-center text-lg text-brand hover:bg-brand/10 rounded-full">+</button>
                                          </div>
                                        </div>
                                      </div>
                                    ))}
                                  </div>

                                  <div className="mt-4 space-y-2 border-t border-ink/10 pt-4 text-sm">
                                    <div className="flex justify-between"><span className="text-ink/50">Items</span><span className="font-semibold text-ink">{t.count}</span></div>
                                    <div className="flex justify-between"><span className="text-ink/50">Subtotal</span><span className="font-semibold text-ink">{fmt(t.subtotal)}</span></div>
                                    {menu.taxPct > 0 && (
                                      <div className="flex justify-between"><span className="text-ink/50">Tax ({menu.taxPct}%)</span><span className="font-semibold text-ink">{fmt(t.tax)}</span></div>
                                    )}
                                    {menu.gratuityPct > 0 && (
                                      <div className="flex justify-between"><span className="text-ink/50">Gratuity ({menu.gratuityPct}%)</span><span className="font-semibold text-ink">{fmt(t.gratuity)}</span></div>
                                    )}
                                    {t.fees.map((f, fi) => (
                                      <div key={fi} className="flex justify-between"><span className="text-ink/50">{f.label}</span><span className="font-semibold text-ink">{fmt(f.amount)}</span></div>
                                    ))}
                                  </div>

                                  {menu.minSpend > 0 && (
                                    t.minMet ? (
                                      <div className="mt-3 flex items-center gap-2 rounded-lg bg-brand/10 px-3 py-2.5 text-sm font-semibold text-brand">
                                        <Check size={13} /> {minLabel} minimum spend met
                                      </div>
                                    ) : (
                                      <div className="mt-3 rounded-lg bg-amber-50 px-3 py-2.5 text-sm font-semibold text-amber-700">
                                        {fmt(menu.minSpend - t.subtotal)} more to reach the {minLabel} minimum
                                      </div>
                                    )
                                  )}

                                  <div className="mt-4 flex items-baseline justify-between gap-3 border-t border-ink/10 pt-4">
                                    <span className="text-xs font-semibold uppercase tracking-widest text-ink/40">Grand Total</span>
                                    <span className="font-heading text-3xl font-bold text-ink">{fmt(t.total)}</span>
                                  </div>
                                </div>
                              );
                            })()}
                            {pkg.durationOptions ? (
                              <div className="mt-6 flex min-h-[64px] flex-1 overflow-hidden rounded-3xl border-2 border-brand">
                                {pkg.durationOptions.map((opt, optIdx) => {
                                  const optActive = pkgActive && (pkgOption[idx] ?? 0) === optIdx;
                                  return (
                                    <motion.button
                                      key={opt.label}
                                      type="button"
                                      whileTap={{ scale: 0.97 }}
                                      aria-pressed={optActive}
                                      onClick={(e) => { e.stopPropagation(); choosePackageOption(idx, optIdx); }}
                                      className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 px-3 py-3 text-center transition-all duration-300 ${
                                        optIdx > 0 ? "border-l-2 border-brand" : ""
                                      } ${optActive ? "bg-brand text-white" : "bg-white text-brand hover:bg-brand/10"}`}
                                    >
                                      <span className="text-balance text-lg font-bold leading-snug">
                                        {opt.label}{optActive ? " ✓" : ""}
                                      </span>
                                      {opt.detail && (
                                        <span className={`text-xs ${optActive ? "text-white/75" : "text-brand/70"}`}>{opt.detail}</span>
                                      )}
                                      <span className={`whitespace-nowrap text-lg font-normal ${optActive ? "text-white/85" : "text-brand/80"}`}>
                                        {isV2 && pkg.priceDisplay === "total"
                                          ? `${fmt(opt.pricePerPerson * groupSize)} total`
                                          : `$${Number.isInteger(opt.pricePerPerson) ? opt.pricePerPerson : opt.pricePerPerson.toFixed(2)}/person`}
                                      </span>
                                    </motion.button>
                                  );
                                })}
                              </div>
                            ) : (
                            <>
                                  <div className={`mt-6 border-t border-ink/10 pt-4 ${isV2 && pkg.menu ? "hidden" : ""}`}>
                                    {isSkiPkg(pkg) ? (
                                <p className="font-heading text-3xl font-bold text-ink">
                                  {fmt(SKI_PRICE_PER_PERSON)}
                                  <span className="ml-0.5 text-base font-normal text-ink/50">/person</span>
                                </p>
                              ) : (
                                        isV2 && pkg.priceDisplay === "total" ? (
                                          <p className="font-heading text-3xl font-bold text-ink">
                                            {fmt(pkg.pricePerPerson * groupSize)}
                                            <span className="ml-1.5 text-base font-normal text-ink/50">total</span>
                                          </p>
                                        ) : (
                                          <VenuePackagePrice pkg={pkg} uniform={isKalsu && pkg.name === "The Heights Social"} />
                                        )
                              )}
                            </div>
                            <div className="mt-4">
                              <motion.button
                                whileTap={{ scale: 0.97 }}
                                onClick={(e) => { e.stopPropagation(); togglePackage(idx); }}
                                className={`w-full rounded-full py-3 text-sm font-semibold uppercase tracking-widest transition-all duration-300 ${
                                  pkgActive
                                    ? "bg-brand text-white"
                                    : "border-2 border-brand text-brand hover:bg-brand hover:text-white"
                                }`}
                              >
                                {pkgActive ? "Selected ✓" : "Select This Package"}
                              </motion.button>
                            </div>
                            </>
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                  {includedVenuePackages.length > 0 && (
                    <>
                      <p className="mt-10 text-center text-xs font-semibold uppercase tracking-widest text-ink/40">
                        Also Included
                      </p>
                      <div className="mt-4 grid gap-6 sm:grid-cols-2">
                        {includedVenuePackages.map(({ pkg }) => (
                          <motion.div
                            key={pkg.id}
                            initial={{ opacity: 0, y: 32 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: "-60px" }}
                            transition={{ duration: 0.5 }}
                            className="relative flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-2 ring-brand shadow-xl shadow-brand/15"
                          >
                            <span className="absolute right-4 top-4 z-10 rounded-full bg-brand px-3 py-1 text-xs font-semibold uppercase tracking-widest text-white">
                              Included
                            </span>
                            <div className="flex flex-1 flex-col px-6 pb-6 pt-6">
                              <h3 className="font-heading text-xl font-bold text-ink pr-20">{pkg.name}</h3>
                              {pkg.inclusions && (
                              <ul className="mt-4 space-y-2">
                                {pkg.inclusions.split(",").map((item) => (
                                  <li key={item.trim()} className="flex items-center gap-2 text-sm text-ink/70">
                                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#4D8397" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                                      <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                    {item.trim()}
                                  </li>
                                ))}
                              </ul>
                              )}
                              <div className="mt-6 border-t border-ink/10 pt-4">
                                <VenuePackagePrice pkg={pkg} uniform={isKalsu && pkg.name === "The Heights Social"} />
                              </div>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    </>
                  )}
                </>
                )
              ) : (
                <div className="mt-10 flex flex-col items-center justify-center rounded-2xl bg-white px-6 py-16 text-center ring-1 ring-ink/8 shadow-sm">
                  <h3 className="font-heading text-2xl font-bold text-ink">Venue TBD</h3>
                  <p className="mt-3 max-w-md text-sm text-ink/60">
                    Venue packages aren&apos;t available for {hotel?.destination ?? "this destination"}. We&apos;ll follow up with venue options once confirmed.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Cruise option (hybrid only) */}
          {isHybrid && proposal.cruise_name && (
            <div className="mt-20">
              <div className="relative py-6 text-center">
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                  <div className="h-px w-full bg-ink/15" />
                </div>
                <div className="relative inline-block bg-cream px-6">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink/40">
                    Or Set Sail Instead
                  </p>
                </div>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 32 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.5 }}
                className={`relative flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm transition-all duration-300 sm:flex-row ${
                  selectedCruise
                    ? "ring-2 ring-brand shadow-xl shadow-brand/15"
                    : "ring-1 ring-ink/8 hover:shadow-md"
                }`}
              >
                <AnimatePresence>
                  {selectedCruise && (
                    <motion.div
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.5, opacity: 0 }}
                      transition={{ type: "spring", stiffness: 300, damping: 20 }}
                      className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-brand shadow-md"
                    >
                      <Check white />
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="relative h-56 shrink-0 overflow-hidden sm:h-auto sm:w-96">
                  <Image
                    src="https://images.unsplash.com/photo-1548032885-b5e38734688a?w=800"
                    alt={proposal.cruise_name}
                    fill
                    sizes="(max-width: 1024px) 100vw, 384px"
                    className="object-cover"
                  />
                </div>

                <div className="flex flex-1 flex-col px-6 pb-6 pt-5 sm:px-8 sm:py-6">
                  <h3 className="font-heading text-2xl font-bold text-ink">
                    {proposal.cruise_name}
                    {proposal.cruise_ship && (
                      <span className="text-ink/50"> — {proposal.cruise_ship}</span>
                    )}
                  </h3>

                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink/60">
                    {proposal.cruise_sail_date && <span>Sail Date: {proposal.cruise_sail_date}</span>}
                    {proposal.cruise_departs && (
                      <>
                        <span className="text-ink/25">·</span>
                        <span>Departs/Returns: {proposal.cruise_departs}</span>
                      </>
                    )}
                  </div>

                  {proposal.cruise_ports && (
                    <div className="mt-3 border-t border-ink/10 pt-3">
                      <p className="text-xs font-semibold uppercase tracking-widest text-ink/40 mb-1.5">Ports of Call</p>
                      <ul className="space-y-1">
                        {proposal.cruise_ports.split(",").map((port) => (
                          <li key={port.trim()} className="flex items-center gap-2 text-sm text-ink/70">
                            <span className="h-1 w-1 shrink-0 rounded-full bg-ink/40" />
                            {port.trim()}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {proposal.cruise_inclusions && (
                    <div className="mt-3 border-t border-ink/10 pt-3">
                      <ul className="space-y-1.5">
                        {proposal.cruise_inclusions.split(",").map((item) => (
                          <li key={item.trim()} className="flex items-center gap-2 text-sm text-ink/70">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#4D8397" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                            {item.trim()}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {proposal.cruise_exclusions && (
                    <p className="mt-3 text-xs italic text-ink/40">
                      Does not include: {proposal.cruise_exclusions}
                    </p>
                  )}

                  <div className="mt-4 flex flex-1 items-end justify-between gap-6 border-t border-ink/10 pt-4">
                    <p className="font-heading text-3xl font-bold text-ink">
                      {fmt(proposal.cruise_price_per_person ?? 0)}
                      <span className="ml-0.5 text-base font-normal text-ink/50">/person</span>
                    </p>
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      onClick={selectCruise}
                      className={`shrink-0 rounded-full px-8 py-3 text-sm font-semibold uppercase tracking-widest transition-all duration-300 ${
                        selectedCruise
                          ? "bg-brand text-white"
                          : "border-2 border-brand text-brand hover:bg-brand hover:text-white"
                      }`}
                    >
                      {selectedCruise ? "Selected ✓" : "Select This Option"}
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}

          {/* Venue card (standard only) */}
          {proposal.venue_name && !isHybrid && (
            <div className="mt-14">
              <div className="flex items-center gap-5 mb-6">
                <p className="eyebrow">Venue &amp; Event</p>
                <div className="flex-1 border-t border-ink/15" />
              </div>
              <div className="flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-ink/8 shadow-sm sm:flex-row">
                {/* Left: image */}
                {proposal.venue_image_url && (
                  <div className="relative h-52 shrink-0 overflow-hidden sm:h-auto sm:w-80">
                    <Image
                      src={proposal.venue_image_url}
                      alt={proposal.venue_name}
                      fill
                      sizes="(max-width: 640px) 100vw, 320px"
                      className="object-cover object-center"
                    />
                  </div>
                )}
                {/* Right: content */}
                <div className="flex flex-1 flex-col px-6 pb-6 pt-4">
                  <h3 className="font-heading text-xl font-bold text-ink">{proposal.venue_name}</h3>
                  <div className="flex h-[52px] flex-col justify-start gap-1 mt-1">
                    {proposal.venue_stars != null && proposal.venue_distance && (
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1.5">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="#4D8397" stroke="#4D8397" strokeWidth="1.5">
                          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                        </svg>
                        <span className="text-sm font-semibold text-ink">4 Stars</span>
                      </div>
                      {proposal.venue_distance && (
                        <>
                          <span className="text-ink/25">·</span>
                          <span className="text-sm text-ink/60">{proposal.venue_distance}</span>
                        </>
                      )}
                    </div>
                    )}
                    {proposal.venue_address && (
                      <p className="text-sm text-ink/50">{proposal.venue_address}</p>
                    )}
                  </div>
                  {proposal.venue_inclusions && (
                    <ul className="mt-3 space-y-1.5 border-t border-ink/10 pt-3">
                      {proposal.venue_inclusions.split(",").map((item) => (
                        <li key={item.trim()} className="flex items-center gap-2 text-sm text-ink/70" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#4D8397" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                          {item.trim()}
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-auto border-t border-ink/10 pt-3">
                    <p className="text-xs font-semibold uppercase tracking-widest text-ink/40 mb-1">Venue Cost</p>
                    <p className="font-heading text-3xl font-bold text-ink">
                      {proposal.venue_per_person !== null ? (
                        <>{fmt(proposal.venue_per_person)}<span className="ml-0.5 text-base font-normal text-ink/50">/person</span></>
                      ) : "TBD"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
          </div>
          )}
        </div>
      </section>

      {/* ════════════════════════ WHAT'S INCLUDED ════════════════════════════ */}
      <section className="bg-night px-5 py-24 sm:px-8">
        <div className="mx-auto max-w-site">
          <div className="text-center">
            <p className="eyebrow-light">Everything handled</p>
            <h2 className="mt-3 font-heading text-4xl font-bold text-white sm:text-5xl">
              What&apos;s Included In Your Trip
            </h2>
            <p className="mt-4 text-lg text-cream/55">
              From the moment you book to the moment you get home.
            </p>
          </div>

          <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {INCLUSIONS.map((item, i) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.5, delay: i * 0.08 }}
                className="rounded-2xl border border-cream/10 bg-white/5 p-7"
              >
                <i className={`ti ${item.icon} text-3xl text-brand-light`} />
                <h3 className="mt-4 font-heading text-lg font-bold text-white">{item.label}</h3>
                <p className="mt-1.5 text-sm text-cream/50">{item.sublabel}</p>
              </motion.div>
            ))}
          </div>
          <p className="mt-10 text-center text-sm italic text-cream/40">
            Not all inclusions apply to every trip. Your proposal reflects the specific services arranged for your group.
          </p>
        </div>
      </section>

      {/* ════════════════════════ PRICING SUMMARY ════════════════════════════ */}
      <section className="bg-cream px-5 py-24 sm:px-8">
        <div className="mx-auto max-w-site">
          <div className="text-center">
            <p className="eyebrow">Summary</p>
            <h2 className="mt-3 font-heading text-4xl font-bold text-ink sm:text-5xl">
              Your Trip Summary
            </h2>
            {!isFixed && (
              <p className="mt-4 text-lg text-ink/60">
                Updates as you make your selections above.
              </p>
            )}

          </div>

          <div className="mx-auto mt-14 max-w-2xl rounded-3xl bg-white p-8 shadow-sm shadow-ink/5 sm:p-10">
            {isFixed ? (
              /* ── Fixed summary ── */
              <div className="space-y-0">
                <div className="mb-1 flex items-center justify-between text-xs font-semibold uppercase tracking-widest text-ink/35">
                  <span>Item</span>
                  <span className="text-right">Per Person</span>
                </div>
                <div className="flex items-center justify-between border-t border-ink/10 py-3">
                  <p className="text-sm font-medium text-ink">Hotel</p>
                  <p className="font-semibold text-ink">{fmt(fixedHotelPP)}</p>
                </div>
                {fixedBusPP > 0 && (
                  <div className="flex items-center justify-between border-t border-ink/10 py-3">
                    <p className="text-sm font-medium text-ink">Charter Bus</p>
                    <p className="font-semibold text-ink">{fmt(fixedBusPP)}</p>
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-ink/10 py-3">
                  <p className="text-sm font-medium text-ink">Venue &amp; Event</p>
                  <p className="font-semibold text-ink">
                    {proposal?.venue_per_person != null ? fmt(fixedVenuePP) : "TBD"}
                  </p>
                </div>
                <div className="mt-1 space-y-3 border-t-2 border-ink/15 pt-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-ink/65">Total Per Person</p>
                    <div className="text-right">
                      {proposal.original_price_per_person != null && (
                        <>
                          <p className="text-sm line-through text-ink/40">{fmt(proposal.original_price_per_person)}/person</p>
                          {proposal.discount_label && (
                            <p className="text-xs text-ink/50">{proposal.discount_label}</p>
                          )}
                        </>
                      )}
                      <p className="font-heading font-bold text-ink">
                        {fmt(fixedTotalPP)}{proposal.original_price_per_person != null ? "/person" : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-brand/10 px-4 py-3">
                    <p className="text-sm font-semibold text-ink">
                      Total Trip Cost
                      <span className="ml-1 font-normal text-ink/50">({groupSize} people)</span>
                    </p>
                    <p className="font-heading text-2xl font-bold text-brand">{fmt(fixedTotalCost)}</p>
                  </div>
                </div>
                {!proposal.payment_notes && (
                  <p className="mt-8 text-xs italic leading-relaxed text-ink/40">
                    A deposit is required upon signing to secure your room block and trip dates. Remaining balance and final payment schedule will be confirmed once vendor contracts are finalized.
                  </p>
                )}
              </div>
            ) : isDestination ? (
              /* ── Destination summary ── */
              <div className="space-y-0">
                <div className="mb-1 flex items-center justify-between text-xs font-semibold uppercase tracking-widest text-ink/35">
                  <span>Item</span>
                  <span className="text-right">Per Person</span>
                </div>
                <div className="flex items-start justify-between border-t border-ink/10 py-3">
                  <div>
                    <p className="text-sm font-medium text-ink">Hotel</p>
                    <p className={`mt-0.5 text-xs ${selectedDestHotelObj ? "text-ink/45" : "text-ink/25"}`}>
                      {selectedDestHotelObj ? `${selectedDestPkg?.city} — ${selectedDestHotelObj.name}` : "—"}
                    </p>
                  </div>
                  <p className="font-semibold text-ink">
                    {selectedDestHotelObj ? fmt(selectedDestHotelObj.perPerson) : "—"}
                  </p>
                </div>
                <div className="flex items-start justify-between border-t border-ink/10 py-3">
                  <div>
                    <p className="text-sm font-medium text-ink">Venue &amp; Event</p>
                    <p className={`mt-0.5 text-xs ${selectedDestPkg ? "text-ink/45" : "text-ink/25"}`}>
                      {selectedDestPkg ? selectedDestPkg.venueName : "—"}
                    </p>
                  </div>
                  <p className="font-semibold text-ink">
                    {selectedDestPkg ? fmt(selectedDestPkg.venuePerPerson) : "—"}
                  </p>
                </div>
                <div className="mt-1 space-y-3 border-t-2 border-ink/15 pt-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-ink/65">Total Per Person</p>
                    <p className="font-heading font-bold text-ink">
                      {selectedDestHotelObj && selectedDestPkg
                        ? fmt(selectedDestHotelObj.perPerson + selectedDestPkg.venuePerPerson)
                        : "—"}
                    </p>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-brand/10 px-4 py-3">
                    <p className="text-sm font-semibold text-ink">
                      Total Trip Cost
                      <span className="ml-1 font-normal text-ink/50">({groupSize} people)</span>
                    </p>
                    <p className="font-heading text-2xl font-bold text-brand">
                      {selectedDestHotelObj && selectedDestPkg
                        ? fmt(Math.round((selectedDestHotelObj.perPerson + selectedDestPkg.venuePerPerson) * groupSize * 100) / 100)
                        : "—"}
                    </p>
                  </div>
                </div>
                <p className="mt-6 text-xs italic leading-relaxed text-ink/40">
                  A deposit is required upon signing to secure your room block and trip dates. Remaining balance and final payment schedule will be confirmed once vendor contracts are finalized.
                </p>
              </div>
            ) : isHybrid ? (
              /* ── Hybrid summary ── */
              selectedCruise ? (
              <>
            {/* Cruise row */}
            <div className="flex items-start justify-between gap-4 border-b border-ink/10 pb-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-ink/40">Cruise</p>
                <p className="mt-1 font-heading text-lg font-bold text-ink">
                  {proposal.cruise_name}{proposal.cruise_ship ? ` — ${proposal.cruise_ship}` : ""}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">Selected</span>
            </div>
            {/* Sail date row */}
            <div className="flex items-start justify-between gap-4 border-b border-ink/10 py-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-ink/40">Sail Date</p>
                <p className="mt-1 font-heading text-lg font-bold text-ink">
                  {proposal.cruise_sail_date ?? "—"}
                </p>
              </div>
            </div>
            {/* Cost breakdown */}
            <div className="py-5">
              <div className="mb-1 flex items-center justify-between text-xs font-semibold uppercase tracking-widest text-ink/35">
                <span>Item</span>
                <div className="flex shrink-0 gap-4">
                  <span className="w-[88px] text-right">Per Person</span>
                  <span className="w-[100px] text-right">Total</span>
                </div>
              </div>
              <div className="flex items-start justify-between gap-3 border-t border-ink/10 py-3">
                <div>
                  <p className="text-sm font-medium text-ink">Cruise</p>
                  <p className="mt-0.5 text-xs text-ink/45">{proposal.cruise_name}</p>
                </div>
                <div className="flex shrink-0 gap-4">
                  <p className="w-[88px] text-right font-semibold text-ink">{fmt(proposal.cruise_price_per_person ?? 0)}</p>
                  <p className="w-[100px] text-right font-semibold text-ink">{fmt(Math.round((proposal.cruise_price_per_person ?? 0) * groupSize * 100) / 100)}</p>
                </div>
              </div>
              <div className="mt-1 space-y-3 border-t-2 border-ink/15 pt-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-ink/65">Total Per Person</p>
                  <p className="font-heading font-bold text-ink">{fmt(proposal.cruise_price_per_person ?? 0)}</p>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-brand/10 px-4 py-3">
                  <p className="text-sm font-semibold text-ink">
                    Total Trip Cost
                    <span className="ml-1 font-normal text-ink/50">({groupSize} people)</span>
                  </p>
                  <p className="font-heading text-2xl font-bold text-brand">{fmt(Math.round((proposal.cruise_price_per_person ?? 0) * groupSize * 100) / 100)}</p>
                </div>
              </div>
              <p className="mt-6 text-xs italic leading-relaxed text-ink/40">
                A deposit is required upon signing to secure your cabin block and sail date. Remaining balance and final payment schedule will be confirmed once vendor contracts are finalized.
              </p>
            </div>
            </>
              ) : (
              <>
            {/* Hotel row */}
            <div className="flex items-start justify-between gap-4 border-b border-ink/10 pb-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-ink/40">Hotel</p>
                <p className={`mt-1 font-heading text-lg font-bold transition-colors ${hotel ? "text-ink" : "text-ink/25"}`}>
                  {hotel ? hotel.name : "—"}
                </p>
              </div>
              {hotel && <span className="shrink-0 rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">Selected</span>}
            </div>
            {/* Dates row */}
            <div className="flex items-start justify-between gap-4 border-b border-ink/10 py-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-ink/40">Dates</p>
                <p className={`mt-1 font-heading text-lg font-bold transition-colors ${dateOpt ? "text-ink" : "text-ink/25"}`}>
                  {dateOpt ? dateOpt.range : "—"}
                </p>
              </div>
              {dateOpt && <span className="shrink-0 rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">{dateOpt.nights} nights</span>}
            </div>
            {/* Venue row(s) */}
            {hasFixedHybridVenue && (
              <div className="flex items-start justify-between gap-4 border-b border-ink/10 py-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-ink/40">Venue</p>
                  <p className="mt-1 font-heading text-lg font-bold text-ink">{proposal.venue_name ?? "—"}</p>
                </div>
                <span className="shrink-0 rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">Included</span>
              </div>
            )}
            {includedVenuePackages.map(({ pkg }) => (
              <div key={pkg.id} className="flex items-start justify-between gap-4 border-b border-ink/10 py-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-ink/40">Venue</p>
                  <p className="mt-1 font-heading text-lg font-bold text-ink">{pkg.name}</p>
                </div>
                <span className="shrink-0 rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">Included</span>
              </div>
            ))}
            {hasSelectableVenuePackages && (
              isMultiPkg ? (
                selectedPkgsList.length > 0 ? (
                  selectedPkgsList.map((pkg) => (
                    <div key={pkg.id} className="flex items-start justify-between gap-4 border-b border-ink/10 py-5">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-widest text-ink/40">Venue Package</p>
                        <p className="mt-1 font-heading text-lg font-bold text-ink">{pkg.name}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">Selected</span>
                    </div>
                  ))
                ) : (
                  <div className="flex items-start justify-between gap-4 border-b border-ink/10 py-5">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-widest text-ink/40">Venue Package</p>
                      <p className="mt-1 font-heading text-lg font-bold text-ink/25">—</p>
                    </div>
                  </div>
                )
              ) : (
                <div className="flex items-start justify-between gap-4 border-b border-ink/10 py-5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-ink/40">Venue Package</p>
                    <p className={`mt-1 font-heading text-lg font-bold transition-colors ${selectedPkg ? "text-ink" : "text-ink/25"}`}>
                      {selectedPkg ? selectedPkg.name : "—"}
                    </p>
                  </div>
                  {selectedPkg && <span className="shrink-0 rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">Selected</span>}
                </div>
              )
            )}
            {/* Cost breakdown */}
            <div className="py-5">
              <div className="mb-1 flex items-center justify-between text-xs font-semibold uppercase tracking-widest text-ink/35">
                <span>Item</span>
                <div className="flex shrink-0 gap-4">
                  <span className="w-[88px] text-right">Per Person</span>
                  <span className="w-[100px] text-right">Total</span>
                </div>
              </div>
              <div className="flex items-start justify-between gap-3 border-t border-ink/10 py-3">
                <div>
                  <p className="text-sm font-medium text-ink">Hotel</p>
                  {isKalsu ? (
                    <p className="mt-0.5 text-xs text-ink/45">{KALSU_JW_HOTEL_NAME}</p>
                  ) : (
                    hotel && <p className="mt-0.5 text-xs text-ink/45">{hotel.name}</p>
                  )}
                </div>
                <div className="flex shrink-0 gap-4">
                  <p className="w-[88px] text-right font-semibold text-ink">{isPikeFau || isKalsu ? "" : dateOpt ? fmt(dateOpt.pricePerPerson) : "—"}</p>
                  <p className="w-[100px] text-right font-semibold text-ink">{isKalsu ? fmt(KALSU_JW_TOTAL_COST) : dateOpt ? fmt(Math.round(dateOpt.pricePerPerson * groupSize * 100) / 100) : "—"}</p>
                </div>
              </div>
              {hotel && hotel.busPerPerson > 0 && (
                <div className="flex items-center justify-between gap-3 border-t border-ink/10 py-3">
                  <p className="text-sm font-medium text-ink">Charter Bus</p>
                  <div className="flex shrink-0 gap-4">
                    <p className="w-[88px] text-right font-semibold text-ink">{fmt(hotel.busPerPerson)}</p>
                    <p className="w-[100px] text-right font-semibold text-ink">{fmt(Math.round(hotel.busPerPerson * groupSize * 100) / 100)}</p>
                  </div>
                </div>
              )}
              {hasFixedHybridVenue && (
                <div className="flex items-center justify-between gap-3 border-t border-ink/10 py-3">
                  <p className="text-sm font-medium text-ink">Venue</p>
                  <div className="flex shrink-0 gap-4">
                    <p className="w-[88px] text-right font-semibold text-ink">{proposal.venue_per_person != null ? fmt(proposal.venue_per_person) : "—"}</p>
                    <p className="w-[100px] text-right font-semibold text-ink">{proposal.venue_per_person != null ? fmt(Math.round(proposal.venue_per_person * groupSize * 100) / 100) : "—"}</p>
                  </div>
                </div>
              )}
              {includedVenuePackages.map(({ pkg }) => (
                <div key={pkg.id} className="flex items-center justify-between gap-3 border-t border-ink/10 py-3">
                  <p className="text-sm font-medium text-ink">{pkg.name}</p>
                  <div className="flex shrink-0 gap-4">
                    <p className="w-[88px] text-right font-semibold text-ink">{fmt(pkg.pricePerPerson)}</p>
                    <p className="w-[100px] text-right font-semibold text-ink">{fmt(Math.round(pkg.pricePerPerson * groupSize * 100) / 100)}</p>
                  </div>
                </div>
              ))}
              {hasSelectableVenuePackages && (
                isMultiPkg ? (
                  selectedPkgsList.length > 0 ? (
                    selectedPkgsList.map((pkg) => (
                      isSkiPkg(pkg) ? (
                        <div key={pkg.id} className="flex items-start justify-between gap-3 border-t border-ink/10 py-3">
                          <div>
                            <p className="text-sm font-medium text-ink">{pkg.name}</p>
                            <p className="mt-0.5 text-xs text-ink/45">{skiCount} {skiCount === 1 ? "person" : "people"} attending</p>
                          </div>
                          <div className="flex shrink-0 gap-4">
                            <p className="w-[88px] text-right font-semibold text-ink">{fmt(SKI_PRICE_PER_PERSON)}</p>
                            <p className="w-[100px] text-right font-semibold text-ink">{fmt(skiTotal)}</p>
                          </div>
                        </div>
                      ) : (
                      <div key={pkg.id} className="flex items-center justify-between gap-3 border-t border-ink/10 py-3">
                        <p className="text-sm font-medium text-ink">{pkg.name}</p>
                        <div className="flex shrink-0 gap-4">
                          <p className="w-[88px] text-right font-semibold text-ink">{pkg.displayPrice ? "" : fmt(pkg.pricePerPerson)}</p>
                          <p className="w-[100px] text-right font-semibold text-ink">{pkg.displayPrice ? pkg.displayPrice.trim().split(" ")[0] : fmt(Math.round(pkg.pricePerPerson * groupSize * 100) / 100)}</p>
                        </div>
                      </div>
                      )
                    ))
                  ) : (
                    <div className="flex items-center justify-between gap-3 border-t border-ink/10 py-3">
                      <p className="text-sm font-medium text-ink">Venue Package</p>
                      <div className="flex shrink-0 gap-4">
                        <p className="w-[88px] text-right font-semibold text-ink">—</p>
                        <p className="w-[100px] text-right font-semibold text-ink">—</p>
                      </div>
                    </div>
                  )
                ) : (
                  <div className="flex items-center justify-between gap-3 border-t border-ink/10 py-3">
                    <p className="text-sm font-medium text-ink">Venue Package</p>
                    <div className="flex shrink-0 gap-4">
                      <p className="w-[88px] text-right font-semibold text-ink">{selectedPkg ? fmt(selectedPkg.pricePerPerson) : "—"}</p>
                      <p className="w-[100px] text-right font-semibold text-ink">{selectedPkg ? fmt(Math.round(selectedPkg.pricePerPerson * groupSize * 100) / 100) : "—"}</p>
                    </div>
                  </div>
                )
              )}
              {(() => {
                const baseVenuePP = hasFixedHybridVenue ? proposal.venue_per_person : includedVenuePackagesTotalPP;
                const venuePP = venueSelectionSatisfied && baseVenuePP != null
                  ? baseVenuePP + (isMultiPkg ? selectedPkgsTotalPP : (selectedPkg ? selectedPkg.pricePerPerson : 0))
                  : null;
                let hybridPP = dateOpt && hotel && venuePP != null
                  ? Math.round((dateOpt.pricePerPerson + hotel.busPerPerson + venuePP) * 100) / 100
                  : null;
                let hybridTotal = hybridPP !== null ? Math.round(hybridPP * groupSize * 100) / 100 : null;
                if (isKalsu && hybridTotal !== null && hotel && venuePP != null) {
                  // kalsu: hotel is a flat total; everything else is per person × group, then spread back across the group
                  hybridTotal = Math.round((KALSU_JW_TOTAL_COST + (hotel.busPerPerson + venuePP) * groupSize) * 100) / 100;
                  if (groupSize > 0) hybridPP = Math.round((hybridTotal / groupSize) * 100) / 100;
                }
                if (hybridTotal !== null && skiExtraTotal > 0) {
                  hybridTotal = Math.round((hybridTotal + skiExtraTotal) * 100) / 100;
                  if (groupSize > 0) hybridPP = Math.round((hybridTotal / groupSize) * 100) / 100;
                }
                            // lsuka: per-room-type totals, read from the hotel's "Room Details" section,
                            // e.g. "70 Double Rooms ($107.26 per person)" -> Double Room, 107.26
                            const lsukaRooms = isLsuka && hotel
                              ? (hotel.sections.find((s) => s.title.trim().toLowerCase() === "room details")?.items ?? [])
                                .map((item) => {
                                  const m = item.match(/\$([\d,]+(?:\.\d+)?)\s*per person/i);
                                  if (!m) return null;
                                  const label = item.replace(/\(.*$/, "").trim().replace(/^\d+\s*/, "").replace(/s$/i, "");
                                  return { label, pricePerPerson: Number(m[1].replace(/,/g, "")) };
                                })
                                .filter((r): r is { label: string; pricePerPerson: number } => r !== null)
                              : [];
                            // venues added live as they're selected (0 until they pick one)
                            const liveVenuePP =
                              (baseVenuePP ?? 0) + (isMultiPkg ? selectedPkgsTotalPP : (selectedPkg ? selectedPkg.pricePerPerson : 0));
                            return (
                              <div className="mt-1 space-y-3 border-t-2 border-ink/15 pt-4">
                                {isLsuka && hotel && lsukaRooms.length > 0 ? (
                                  lsukaRooms.map((room) => (
                                    <div key={room.label} className="flex items-center justify-between">
                                      <p className="text-sm text-ink/65">Total Per Person · {room.label}</p>
                                      <p className="font-heading font-bold text-ink">
                                        {fmt(Math.round((room.pricePerPerson + hotel.busPerPerson + liveVenuePP) * 100) / 100)}
                                        <span className="ml-1 text-sm font-normal text-ink/50">per person</span>
                                      </p>
                                    </div>
                                  ))
                                ) : isKalsu ? (
                      KALSU_JW_ROOM_RATES.map((room) => (
                        <div key={room.label} className="flex items-center justify-between">
                          <p className="text-sm text-ink/65">{room.label}</p>
                          <p className="font-heading font-bold text-ink">
                            {hotel && venuePP != null
                              ? <>{fmt(Math.round((room.pricePerPerson + hotel.busPerPerson + venuePP) * 100) / 100)}<span className="ml-1 text-sm font-normal text-ink/50">per person</span></>
                              : "—"}
                          </p>
                        </div>
                      ))
                    ) : (
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-ink/65">Total Per Person</p>
                      <p className="font-heading font-bold text-ink">{hybridPP !== null ? fmt(hybridPP) : "—"}</p>
                    </div>
                    )}
                    <div className="flex items-center justify-between rounded-xl bg-brand/10 px-4 py-3">
                      <p className="text-sm font-semibold text-ink">
                        Total Trip Cost
                        <span className="ml-1 font-normal text-ink/50">({groupSize} people)</span>
                      </p>
                      <p className="font-heading text-2xl font-bold text-brand">{hybridTotal !== null ? fmt(hybridTotal) : "—"}</p>
                    </div>
                  </div>
                );
              })()}
              <p className="mt-6 text-xs italic leading-relaxed text-ink/40">
                A deposit is required upon signing to secure your room block and trip dates. Remaining balance and final payment schedule will be confirmed once vendor contracts are finalized.
              </p>
            </div>
            </>
              )
            ) : (
              <>
            {/* Hotel row */}
            <div className="flex items-start justify-between gap-4 border-b border-ink/10 pb-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-ink/40">Hotel</p>
                <p className={`mt-1 font-heading text-lg font-bold transition-colors ${hotel ? "text-ink" : "text-ink/25"}`}>
                  {hotel ? hotel.name : "—"}
                </p>
              </div>
              {hotel && (
                <span className="shrink-0 rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
                  Selected
                </span>
              )}
            </div>

            {/* Dates row */}
            <div className="flex items-start justify-between gap-4 border-b border-ink/10 py-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-ink/40">Dates</p>
                <p className={`mt-1 font-heading text-lg font-bold transition-colors ${dateOpt ? "text-ink" : "text-ink/25"}`}>
                  {dateOpt ? dateOpt.range : "—"}
                </p>
              </div>
              {dateOpt && (
                <span className="shrink-0 rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
                  {dateOpt.nights} nights
                </span>
              )}
            </div>

            {/* Cost breakdown — itemized */}
            <div className="py-5">
              {/* Column headers */}
              <div className="mb-1 flex items-center justify-between text-xs font-semibold uppercase tracking-widest text-ink/35">
                <span>Item</span>
                <div className="flex shrink-0 gap-4">
                  <span className="w-[88px] text-right">Per Person</span>
                  <span className="w-[100px] text-right">Total</span>
                </div>
              </div>

              {/* Hotel line item */}
              <div className="flex items-start justify-between gap-3 border-t border-ink/10 py-3">
                <div>
                  <p className="text-sm font-medium text-ink">Hotel</p>
                  {hotel && <p className="mt-0.5 text-xs text-ink/45">{hotel.name}</p>}
                </div>
                <div className="flex shrink-0 gap-4">
                  <p className="w-[88px] text-right font-semibold text-ink">
                    {dateOpt ? fmt(dateOpt.pricePerPerson) : "—"}
                  </p>
                  <p className="w-[100px] text-right font-semibold text-ink">
                    {dateOpt ? fmt(Math.round(dateOpt.pricePerPerson * groupSize * 100) / 100) : "—"}
                  </p>
                </div>
              </div>

              {/* Charter Bus line item */}
              {hotel && hotel.busPerPerson > 0 && (
              <div className="flex items-center justify-between gap-3 border-t border-ink/10 py-3">
                <p className="text-sm font-medium text-ink">Charter Bus</p>
                <div className="flex shrink-0 gap-4">
                  <p className="w-[88px] text-right font-semibold text-ink">
                    {fmt(hotel.busPerPerson)}
                  </p>
                  <p className="w-[100px] text-right font-semibold text-ink">
                    {fmt(Math.round(hotel.busPerPerson * groupSize * 100) / 100)}
                  </p>
                </div>
              </div>
              )}

              {/* Venue & Event line item */}
              {proposal.venue_name && (
              <div className="flex items-center justify-between gap-3 border-t border-ink/10 py-3">
                <p className="text-sm font-medium text-ink">Venue &amp; Event</p>
                <div className="flex shrink-0 gap-4">
                  <p className="w-[88px] text-right font-semibold text-ink">
                    {proposal.venue_per_person !== null ? fmt(proposal.venue_per_person) : "TBD"}
                  </p>
                  <p className="w-[100px] text-right font-semibold text-ink">
                    {proposal.venue_per_person !== null ? fmt(Math.round(proposal.venue_per_person * groupSize * 100) / 100) : "TBD"}
                  </p>
                </div>
              </div>
              )}

              {/* Totals */}
              <div className="mt-1 space-y-3 border-t-2 border-ink/15 pt-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-ink/65">Total Per Person</p>
                  <p className="font-heading font-bold text-ink">
                    {dateOpt && hotel ? fmt(dateOpt.pricePerPerson + hotel.busPerPerson + autoIncludedVenuePP) : "—"}
                  </p>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-brand/10 px-4 py-3">
                  <p className="text-sm font-semibold text-ink">
                    Total Trip Cost
                    <span className="ml-1 font-normal text-ink/50">({groupSize} people)</span>
                  </p>
                  <p className="font-heading text-2xl font-bold text-brand">
                    {dateOpt ? fmt(Math.round((totalCost + autoIncludedVenuePP * groupSize) * 100) / 100) : "—"}
                  </p>
                </div>
              </div>
              <p className="mt-6 text-xs italic leading-relaxed text-ink/40">
                A deposit is required upon signing to secure your room block and trip dates. Remaining balance and final payment schedule will be confirmed once vendor contracts are finalized.
              </p>
            </div>
            </>
            )}
          </div>

          {v2HasSchedule && (
            <div className="mx-auto mt-6 max-w-2xl rounded-3xl bg-white p-8 shadow-sm shadow-ink/5 sm:p-10">
              <h3 className="font-heading text-xl font-bold text-ink">Payment Schedule</h3>
              {v2ScheduleLines.length === 0 ? (
                <p className="mt-4 text-sm leading-relaxed text-ink/50">
                  Select your hotel{isHybrid ? " and venue" : ""} to see your payment schedule.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {v2ScheduleDates.map((d) => (
                    <p key={d || "signing"} className="text-sm leading-relaxed text-ink/70">
                      {fmtLongDate(d)}
                      {v2ScheduleLines
                        .filter((p) => p.date === d)
                        .map((p, i) => (
                          <span key={i}>
                            <br />
                            {p.text}: {fmt(p.amount)}
                          </span>
                        ))}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}

          {!isV2 && (isFixed || isHybrid) && proposal.payment_notes && (            <div className="mx-auto mt-6 max-w-2xl rounded-3xl bg-white p-8 shadow-sm shadow-ink/5 sm:p-10">
              <h3 className="font-heading text-xl font-bold text-ink">Payment Schedule</h3>
              <div className="mt-4 space-y-3">
                {proposal.payment_notes.split("\n\n").map((para, i) => (
                  <p key={i} className="text-sm leading-relaxed text-ink/70 whitespace-pre-line">{para}</p>
                ))}
              </div>
            </div>
          )}

        </div>
      </section>

      {/* ════════════════════════ CONTACT ════════════════════════════════════ */}
      <section className="bg-[#4D8397] px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-site">

          {/* Quote */}
          <p className="mx-auto max-w-2xl text-center text-xl italic leading-relaxed text-white sm:text-2xl">
            &ldquo;{proposal.message ?? "If you have any questions before signing, reach out directly."}&rdquo;
          </p>

          {/* Divider */}
          <div className="mx-auto mt-10 h-[2px] w-12 bg-white/30" />

          {/* Contact columns */}
          <div style={{ width: "100%", display: "flex", justifyContent: "center" }}>
          <div className="grid grid-cols-2 gap-48 mx-auto">

            {/* Tyler */}
            <div className="flex flex-col items-start gap-3 text-left">
              <div>
                <p className="font-heading text-xl font-bold text-white">Tyler Daley</p>
                <p className="mt-0.5 text-xs font-semibold uppercase tracking-widest text-white/50">Co-Founder, Trip Operations</p>
              </div>
              <a href="tel:8139093784" className="flex items-center gap-2 text-white/80 transition-colors hover:text-white">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13.07 19.79 19.79 0 0 1 1.61 4.44 2 2 0 0 1 3.6 2.27h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 9.91a16 16 0 0 0 6.18 6.18l.95-.95a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
                <span className="text-sm">(813) 909-3784</span>
              </a>
              <a href="mailto:tylerdaley@otctrips.com" className="flex items-center gap-2 text-white/80 transition-colors hover:text-white">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="4" width="20" height="16" rx="2" />
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
                <span className="text-sm">tylerdaley@otctrips.com</span>
              </a>
            </div>

            {/* Michael */}
            <div className="flex flex-col items-end gap-3 text-right">
              <div>
                <p className="font-heading text-xl font-bold text-white">Michael Vita</p>
                <p className="mt-0.5 text-xs font-semibold uppercase tracking-widest text-white/50">Co-Founder, Client Relations</p>
              </div>
              <a href="tel:7044954614" className="flex items-center gap-2 text-white/80 transition-colors hover:text-white">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13.07 19.79 19.79 0 0 1 1.61 4.44 2 2 0 0 1 3.6 2.27h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 9.91a16 16 0 0 0 6.18 6.18l.95-.95a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
                <span className="text-sm">(704) 495-4614</span>
              </a>
              <a href="mailto:michaelvita@otctrips.com" className="flex items-center gap-2 text-white/80 transition-colors hover:text-white">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="4" width="20" height="16" rx="2" />
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
                <span className="text-sm">michaelvita@otctrips.com</span>
              </a>
            </div>

          </div>
          </div>

          {/* Footer note */}
          <p className="mt-14 text-center text-sm text-white/45">
            We are always available. Reach out directly and we will get back to you fast.
          </p>

        </div>
      </section>

      {/* ════════════════════════ CONTRACT ═══════════════════════════════════ */}
      <section className="bg-white px-5 py-24 sm:px-8">
        <div className="mx-auto max-w-site">
          <div className="text-center">
            <p className="eyebrow">{isHybrid ? "Step 3 of 3" : "Step 2 of 2"}</p>
            <h2 className="mt-3 font-heading text-4xl font-bold text-ink sm:text-5xl">
              Review Your Contract
            </h2>
            <p className="mt-4 text-lg text-ink/60">
              Read through the terms below before locking in your trip.
            </p>
          </div>

          <div className="mx-auto mt-14 max-w-3xl">
            <div className="rounded-2xl border border-ink/10 bg-cream/40 p-6 sm:p-8">
              {/* Scrollable contract */}
              <div
                className="max-h-96 overflow-y-auto rounded-xl bg-white p-6 text-sm leading-relaxed text-ink/65 sm:p-8"
                style={{ scrollbarWidth: "thin" }}
              >
                <pre className="whitespace-pre-wrap font-sans">{CONTRACT_TEXT}</pre>
              </div>

              {/* Agree checkbox */}
              <label className="mt-6 flex cursor-pointer items-start gap-3">
                <div className="mt-0.5 h-5 w-5 shrink-0">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    className="sr-only"
                  />
                  <motion.div
                    animate={agreed ? { scale: [1, 1.15, 1] } : {}}
                    transition={{ duration: 0.25 }}
                    className={`flex h-5 w-5 items-center justify-center rounded border-2 transition-all duration-200 ${
                      agreed ? "border-brand bg-brand" : "border-ink/25 bg-white"
                    }`}
                  >
                    {agreed && <Check white />}
                  </motion.div>
                </div>
                <span className="text-sm leading-relaxed text-ink/70">
                  I have read and agree to the terms and conditions above
                </span>
              </label>
            </div>

            {/* Name / Date fields */}
            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-widest text-ink/45">
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-widest text-ink/45">
                  Date
                </label>
                <input
                  type="text"
                  value={todayStr}
                  readOnly
                  className="w-full cursor-default rounded-lg border border-ink/10 bg-ink/[0.03] px-4 py-3 text-ink/55"
                />
              </div>
            </div>

            {/* Signature field */}
            <div className="mt-5">
              <label className="mb-2 block text-xs font-semibold uppercase tracking-widest text-ink/45">
                Signature — type your name to sign
              </label>
              <input
                type="text"
                value={signature}
                onChange={(e) => setSignature(e.target.value)}
                placeholder="Type your name here to generate your signature"
                className="input-field"
              />
              <AnimatePresence>
                {signature && (
                  <motion.div
                    initial={{ opacity: 0, y: -8, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: "auto" }}
                    exit={{ opacity: 0, y: -8, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-3 rounded-xl border border-brand/20 bg-brand/5 px-5 py-4">
                      <p className="mb-2 text-xs text-ink/35">Signature preview</p>
                      <p
                        className="text-4xl text-ink/75"
                        style={{ fontFamily: "var(--font-dancing)" }}
                      >
                        {signature}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════ CONFIRM ════════════════════════════════════ */}
      <section className="bg-night px-5 py-16 sm:px-8">
        <div className="mx-auto max-w-site">
          <AnimatePresence>
            {!canConfirm && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="mb-5 text-center text-sm text-cream/35"
              >
                {isFixed
                  ? "Agree to the contract terms to continue"
                  : isHybrid && selectedCruise
                    ? "Agree to the contract terms to continue"
                    : isDestination
                      ? selectedDestination === null
                        ? "Select a destination to continue"
                        : "Agree to the contract terms to continue"
                      : selectedHotel === null
                        ? "Select a hotel and dates to continue"
                        : selectedDate === null
                          ? "Pick your dates inside the hotel card to continue"
                          : isHybrid && !venueSelectionSatisfied
                            ? "Select a venue package to continue"
                            : "Agree to the contract terms to continue"}
              </motion.p>
            )}
          </AnimatePresence>

          <motion.button
            whileTap={canConfirm ? { scale: 0.985 } : {}}
            onClick={handleConfirm}
            disabled={!canConfirm}
            className={`w-full rounded-full py-5 font-heading text-lg font-bold uppercase tracking-widest transition-all duration-300 ${
              canConfirm
                ? "cursor-pointer bg-brand text-white shadow-lg shadow-brand/30 hover:bg-brand-dark hover:shadow-xl hover:shadow-brand/40"
                : "cursor-not-allowed bg-white/10 text-white/25"
            }`}
          >
            Lock In My Trip
          </motion.button>
        </div>
      </section>

    </div>
  );
}
