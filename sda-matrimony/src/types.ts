export interface Profile {
  id: string;
  fullName: string;
  email?: string;
  gender: 'Male' | 'Female';
  age: number;
  dateOfBirth: string;
  denomination: string;
  division: string;
  subcaste?: string;
  motherTongue: string;
  location?: string;
  maritalStatus: 'Unmarried' | 'Widow' | 'Divorced' | 'Separated';
  height: string;
  physicalStatus: 'Normal' | 'Physically Challenged';
  familyStatus: 'Middle' | 'Upper Middle' | 'Rich';
  familyType: 'Joint' | 'Nuclear';
  highestEducation: string;
  employedIn: string;
  occupation: string;
  annualIncome: string;
  workLocation: string;
  religiousValues: string;
  image: string;
  bio: string;
  verified: boolean;
  moderationStatus?: 'clear' | 'pending_review' | 'approved' | 'rejected';
  authenticityScore?: number;
  status?: string;

  // New fields
  vegNonVeg?: 'Veg' | 'Non-Veg' | string;
  drinks?: 'No' | 'Occasionally' | 'Yes' | string;
  smoking?: 'No' | 'Yes' | string;
  schoolName?: string;
  collegeName?: string;
  hobbies?: string;
  interests?: string;
  favoriteBibleVerse?: string;
  aboutMe?: string;
  partnerPreference?: string;

  // Additional Faith, Family, Health & Partner Preferences fields
  baptizedSdaMember?: 'Yes' | 'No' | 'In Process' | string;
  yearsAsSdaMember?: number | string;
  faithLevel?: 'Strong SDA Believer' | 'Moderate SDA Believer' | 'Spiritually Growing' | 'Open to Grow' | string;
  hasChildren?: 'Yes' | 'No' | string;
  childrenCount?: number | string;
  bloodGroup?: 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-' | string;
  prefMinAge?: number | string;
  prefMaxAge?: number | string;
  prefMinHeight?: string;
  prefMaxHeight?: string;
  acceptableMaritalStatus?: string[] | string;
  childrenPreference?: 'Want Kids' | "Don't Want" | 'Open' | string;
  partnerEducationPreference?: 'High School' | 'Diploma' | 'Undergraduate' | 'Postgraduate' | 'Doctorate' | 'Professional Degree' | 'Any' | string;
  partnerFaithLevel?: 'Must be SDA' | 'Preferred SDA' | 'Open' | string;

  // Medical Details
  weight?: string;
  overallHealth?: string;
  anyChronicIllness?: 'Yes' | 'No' | string;
  chronicIllnessDetails?: string;
  onLongTermMedication?: 'Yes' | 'No' | string;
  medicationDetails?: string;
  exerciseHabits?: string;
}

export interface RegistrationData {
  profileFor: string;
  fullName: string;
  email: string;
  mobile: string;
  gender?: string;
  password?: string;
  confirmPassword?: string;
  // Step 1 - Basic Details
  dateOfBirth?: string;
  denomination?: string;
  division?: string;
  subcaste?: string;
  motherTongue?: string;
  // Step 2 - Religious Details
  marryFrom?: 'Same Division' | 'Other Divisions Also' | string;
  religiousValues?: string;
  // Step 3 - Personal Details
  maritalStatus?: 'Unmarried' | 'Widow' | 'Divorced' | 'Separated' | string;
  height?: string;
  physicalStatus?: 'Normal' | 'Physically Challenged' | string;
  familyStatus?: 'Middle' | 'Upper Middle' | 'Rich' | string;
  familyType?: 'Joint' | 'Nuclear' | string;
  // Step 4 - Professional Details
  highestEducation?: string;
  employedIn?: string;
  occupation?: string;
  annualIncome?: string;
  workLocation?: string;

  // New fields
  vegNonVeg?: 'Veg' | 'Non-Veg' | string;
  drinks?: 'No' | 'Occasionally' | 'Yes' | string;
  smoking?: 'No' | 'Yes' | string;
  schoolName?: string;
  collegeName?: string;
  hobbies?: string;
  interests?: string;
  favoriteBibleVerse?: string;
  aboutMe?: string;
  partnerPreference?: string;

  // Additional Faith, Family, Health & Partner Preferences fields
  baptizedSdaMember?: 'Yes' | 'No' | 'In Process' | string;
  yearsAsSdaMember?: number | string;
  faithLevel?: 'Strong SDA Believer' | 'Moderate SDA Believer' | 'Spiritually Growing' | 'Open to Grow' | string;
  hasChildren?: 'Yes' | 'No' | string;
  childrenCount?: number | string;
  bloodGroup?: 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-' | string;
  prefMinAge?: number | string;
  prefMaxAge?: number | string;
  prefMinHeight?: string;
  prefMaxHeight?: string;
  acceptableMaritalStatus?: string[] | string;
  childrenPreference?: 'Want Kids' | "Don't Want" | 'Open' | string;
  partnerEducationPreference?: 'High School' | 'Diploma' | 'Undergraduate' | 'Postgraduate' | 'Doctorate' | 'Professional Degree' | 'Any' | string;
  partnerFaithLevel?: 'Must be SDA' | 'Preferred SDA' | 'Open' | string;

  // Medical Details
  weight?: string;
  overallHealth?: string;
  anyChronicIllness?: 'Yes' | 'No' | string;
  chronicIllnessDetails?: string;
  onLongTermMedication?: 'Yes' | 'No' | string;
  medicationDetails?: string;
  exerciseHabits?: string;
  location?: string;
  moderationStatus?: 'clear' | 'pending_review' | 'approved' | 'rejected';
  authenticityScore?: number;
}

export type DocumentType = 'church_membership' | 'baptism' | 'education' | 'employment' | 'identity';
export type VerificationStatus = 'pending' | 'verified' | 'rejected' | 'flagged';

export interface Certificate {
  id: string;
  profile_id: string;
  document_type: DocumentType;
  file_url: string;
  ocr_text?: string;
  extracted_fields: Record<string, string | number | boolean | null>;
  llm_analysis: {
    authenticity_signals: string[];
    red_flags: string[];
    confidence_score: number;
    summary: string;
  };
  trust_score: number;
  status: VerificationStatus;
  reviewer_id?: string;
  reviewed_at?: string;
  created_at: string;
}

