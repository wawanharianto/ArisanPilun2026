/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Participant {
  id: string;
  name: string;
  orderNumber: number | null; // 1 to 8 once shuffled
  assignedCountry: string | null; // country name once drawn
  drawTimestamp?: string; // when they drew their country
}

export interface DrawState {
  participants: Participant[];
  initialCountries: string[];
  remainingCountries: string[];
  remainingOrderNumbers: number[]; // remaining order numbers [1..8] for Phase 1
  currentPhase1Index: number; // 0 to 7 indicating the participant currently drawing their order number
  currentStep: number; // 0 to 7 indicating the index of the participant currently drawing their country (Phase 2)
  stage: 'setup' | 'first_drawer_selection' | 'phase1_drawing' | 'phase1_done' | 'phase2_drawing' | 'phase2_done';
  isDarkMode: boolean;
}

export const DEFAULT_PARTICIPANTS: string[] = [
  "Angga MU Bali",
  "Felix Jao",
  "Firman Resing",
  "Wawan",
  "Farhan",
  "Tri",
  "Min",
  "Arianto"
];

export const DEFAULT_COUNTRIES: string[] = [
  "Prancis",
  "Maroko",
  "Norwegia",
  "Inggris",
  "Portugal",
  "Belgia",
  "Argentina",
  "Swiss"
];

export const COUNTRY_FLAGS: Record<string, string> = {
  "Prancis": "🇫🇷",
  "Maroko": "🇲🇦",
  "Norwegia": "🇳🇴",
  "Inggris": "🏴󠁧󠁢󠁥󠁮󠁧󠁿",
  "Portugal": "🇵🇹",
  "Belgia": "🇧🇪",
  "Argentina": "🇦🇷",
  "Swiss": "🇨🇭",
  "France": "🇫🇷",
  "Morocco": "🇲🇦",
  "Norway": "🇳🇴",
  "England": "🏴󠁧󠁢󠁥󠁮󠁧󠁿",
  "Belgium": "🇧🇪",
  "Switzerland": "🇨🇭"
};

export const COUNTRY_COLORS: Record<string, string> = {
  "Prancis": "from-blue-600 to-red-600",
  "Maroko": "from-red-600 to-green-700",
  "Norwegia": "from-red-600 to-blue-800",
  "Inggris": "from-red-500 to-slate-100",
  "Portugal": "from-green-600 to-red-600",
  "Belgia": "from-black via-yellow-500 to-red-600",
  "Argentina": "from-sky-400 via-white to-sky-400",
  "Swiss": "from-red-600 to-red-500"
};
