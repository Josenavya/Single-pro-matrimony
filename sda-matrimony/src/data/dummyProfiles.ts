export interface UserProfile {
  id: string;
  name: string;
  age: number;
  height: string;
  denomination: string;
  profession: string;
  city: string;
  country: string;
  image: string;
  verified: boolean;
  memberId: string;
  membershipType: string;
  completionPercentage: number;
}

export interface MatchProfile {
  id: string;
  name: string;
  age: number;
  height: string;
  denomination: string;
  profession: string;
  city: string;
  state: string;
  image: string;
  verified: boolean;
}

export interface VisitorInfo {
  id: string;
  profileId?: string;
  name: string;
  image: string;
  timeAgo?: string;
  denomination?: string;
  state?: string;
  isNew?: boolean;
}

export interface ChecklistItem {
  id: string;
  title: string;
  description: string;
  isCompleted: boolean;
  icon: string;
  actionLabel: string;
}

export const currentUser: UserProfile = {
  id: "U101",
  name: "Julianne Miller",
  memberId: "SDA10234",
  membershipType: "Grace Member",
  completionPercentage: 60,
  image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300&auto=format&fit=crop&q=80",
  age: 28,
  height: "5'6\"",
  denomination: "Adventist",
  profession: "Marketing Manager",
  city: "Los Angeles",
  country: "USA",
  verified: true
};

export const incompleteTasks: ChecklistItem[] = [
  {
    id: "task_photo",
    title: "Add Profile Photo",
    description: "Profiles with photos receive 8x more responses. Upload today.",
    isCompleted: true,
    icon: "Camera",
    actionLabel: "Add Photo"
  },
  {
    id: "task_phone",
    title: "Verify Mobile Number",
    description: "Keep your account secure with one-step SMS OTP verification.",
    isCompleted: true,
    icon: "PhoneCall",
    actionLabel: "Verify Now"
  },
  {
    id: "task_education",
    title: "Add Education Details",
    description: "Share your academic journey and professional certifications.",
    isCompleted: false,
    icon: "GraduationCap",
    actionLabel: "Add Details"
  },
  {
    id: "task_profession",
    title: "Add Professional Details",
    description: "Write your current occupation, work experience, and industry.",
    isCompleted: false,
    icon: "Briefcase",
    actionLabel: "Add Details"
  },
  {
    id: "task_preferences",
    title: "Add Partner Preferences",
    description: "Update your target age range, location, and denomination search bounds.",
    isCompleted: false,
    icon: "HeartHandshake",
    actionLabel: "Set Preferences"
  }
];

export const recommendedMatches: MatchProfile[] = [
  {
    id: "M201",
    name: "David Wilson",
    age: 32,
    height: "5'11\"",
    denomination: "Adventist",
    profession: "Doctor",
    city: "Los Angeles",
    state: "CA",
    image: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=500&auto=format&fit=crop&q=80",
    verified: true
  },
  {
    id: "M202",
    name: "Michael Reed",
    age: 29,
    height: "6'1\"",
    denomination: "Adventist",
    profession: "Engineer",
    city: "Seattle",
    state: "WA",
    image: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=500&auto=format&fit=crop&q=80",
    verified: true
  },
  {
    id: "M203",
    name: "Samuel Thompson",
    age: 34,
    height: "5'10\"",
    denomination: "Adventist",
    profession: "Architect",
    city: "Portland",
    state: "OR",
    image: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=500&auto=format&fit=crop&q=80",
    verified: true
  }
];

export const recentVisitors: VisitorInfo[] = [
  {
    id: "V301",
    name: "James K.",
    timeAgo: "2 hours ago",
    image: "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=200&auto=format&fit=crop&q=80"
  },
  {
    id: "V302",
    name: "Robert M.",
    timeAgo: "5 hours ago",
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80"
  },
  {
    id: "V303",
    name: "Stephen L.",
    timeAgo: "Yesterday",
    image: "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=200&auto=format&fit=crop&q=80"
  }
];


