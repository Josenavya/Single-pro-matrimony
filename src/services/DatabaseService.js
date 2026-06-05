import { 
  collection, 
  getDocs, 
  getDoc,
  doc, 
  updateDoc, 
  setDoc,
  query, 
  where, 
  addDoc, 
  serverTimestamp,
  orderBy,
  onSnapshot,
  increment,
  deleteDoc
} from "firebase/firestore";
import { db, storage, isMockMode } from "../firebase/firebaseConfig";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

// Seed Profiles for Local Mock Database (Christian Niche only)
const SEED_USERS = [
  {
    uid: "user_01",
    username: "Daisy",
    fullName: "Daisy D'Souza",
    profilePhoto: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=500&auto=format&fit=crop&q=80",
    age: 21,
    gender: "Female",
    religion: "Christian",
    denomination: "Catholic",
    sabbathObservance: "High",
    prayerFrequency: "Daily",
    ministryInvolvement: "Choir Member",
    profession: "Software Engineer",
    education: "M.E. in Computer Science",
    location: "Mumbai",
    bio: "Passionate soft-spoken engineer looking for a faithful Christian partner who shares my love for technology, classical hymns, and evening walks.",
    verifiedBadge: false,
    status: "pending",
    rejectionReason: "",
    flagReason: "",
    createdAt: new Date(Date.now() - 86400000 * 3),
    lifestyle: "Vegetarian, Non-smoker, Social drinker",
    interests: ["Coding", "Photography", "Travel", "Violin", "Bible Study"],
    familyDetails: "Catholic family. Father is a retired bank manager, mother is a teacher. One younger brother.",
    preferences: {
      minAge: 23,
      maxAge: 28,
      denominations: ["Catholic", "Orthodox"],
      locations: ["Mumbai", "Pune", "Bangalore"]
    },
  },
  {
    uid: "user_02",
    username: "John Doe",
    fullName: "Johnathan Doe",
    profilePhoto: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=500&auto=format&fit=crop&q=80",
    age: 28,
    gender: "Male",
    religion: "Christian",
    denomination: "Protestant",
    sabbathObservance: "Standard",
    prayerFrequency: "Daily",
    ministryInvolvement: "Youth Group",
    profession: "Product Manager",
    education: "MBA - IIM Bangalore",
    location: "Bangalore",
    bio: "A product enthusiast and active church member. Seeking a kind, independent Christian woman to share life and serve the Lord together.",
    verifiedBadge: false,
    status: "pending",
    rejectionReason: "",
    flagReason: "",
    createdAt: new Date(Date.now() - 86400000 * 2),
    lifestyle: "Non-vegetarian, Non-smoker, Non-drinker",
    interests: ["Hiking", "Cooking", "Photography", "Christian podcasts"],
    familyDetails: "Protestant family based in Bangalore. Parents are doctors. Single child.",
    preferences: {
      minAge: 24,
      maxAge: 29,
      denominations: ["Protestant", "Baptist", "Methodist"],
      locations: ["Bangalore", "Chennai"]
    },
  },
  {
    uid: "user_03",
    username: "Priya",
    fullName: "Priya D'Cruz",
    profilePhoto: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500&auto=format&fit=crop&q=80",
    age: 26,
    gender: "Female",
    religion: "Christian",
    denomination: "Catholic",
    sabbathObservance: "High",
    prayerFrequency: "Daily",
    ministryInvolvement: "Sunday School Teacher",
    profession: "UX Designer",
    education: "B.Des from NID",
    location: "Delhi",
    bio: "Creative Catholic mind who loves sketching, volunteering at Sunday school, and church fellowship. Looking for a progressive yet devout life partner.",
    verifiedBadge: true,
    status: "approved",
    rejectionReason: "",
    flagReason: "",
    createdAt: new Date(Date.now() - 86400000 * 10),
    lifestyle: "Vegetarian, Non-smoker, Social drinker",
    interests: ["Sketching", "Historical architecture", "Museums", "Yoga", "Church choir"],
    familyDetails: "Catholic background. Father runs a business, mother is a homemaker. One elder sister married.",
    preferences: {
      minAge: 26,
      maxAge: 31,
      denominations: ["Catholic"],
      locations: ["Delhi", "Gurgaon", "Noida"]
    }
  },
  {
    uid: "user_04",
    username: "Rahul",
    fullName: "Rahul Thomas",
    profilePhoto: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=500&auto=format&fit=crop&q=80",
    age: 29,
    gender: "Male",
    religion: "Christian",
    denomination: "Orthodox",
    sabbathObservance: "Standard",
    prayerFrequency: "Daily",
    ministryInvolvement: "Regular Attendee",
    profession: "Financial Analyst",
    education: "Chartered Accountant (CA)",
    location: "Mumbai",
    bio: "CA with a dry sense of humor. Active in Orthodox church community. I enjoy chess, jogging, and reading Christian history. Looking for a down-to-earth Christian woman.",
    verifiedBadge: true,
    status: "approved",
    rejectionReason: "",
    flagReason: "",
    createdAt: new Date(Date.now() - 86400000 * 8),
    lifestyle: "Vegetarian, Non-smoker, Non-drinker",
    interests: ["Chess", "Running", "History books", "Travel", "Parish activities"],
    familyDetails: "Syrian Orthodox family. Father CA, mother is an artist. Younger sister studying.",
    preferences: {
      minAge: 24,
      maxAge: 29,
      denominations: ["Orthodox", "Catholic"],
      locations: ["Mumbai", "Pune"]
    }
  },
  {
    uid: "user_05",
    username: "Aanya",
    fullName: "Aanya Joseph",
    profilePhoto: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=500&auto=format&fit=crop&q=80",
    age: 27,
    gender: "Female",
    religion: "Christian",
    denomination: "Pentecostal",
    sabbathObservance: "High",
    prayerFrequency: "Multiple times a day",
    ministryInvolvement: "Active Leader",
    profession: "Doctor (Pediatrician)",
    education: "MD in Pediatrics - KMC Manipal",
    location: "Chennai",
    bio: "Dedicated pediatrician who loves kids and worship. Actively lead youth fellowship. Seeking a spiritually strong, professional partner.",
    verifiedBadge: true,
    status: "approved",
    rejectionReason: "",
    flagReason: "",
    createdAt: new Date(Date.now() - 86400000 * 7),
    lifestyle: "Strict Vegetarian, Non-smoker, Non-drinker",
    interests: ["Gospel Music", "Gardening", "Cooking", "Reading", "Worship Leader"],
    familyDetails: "Pentecostal family. Father retired Govt. officer, mother professor. Elder brother in US.",
    preferences: {
      minAge: 27,
      maxAge: 32,
      denominations: ["Pentecostal", "Protestant"],
      locations: ["Chennai", "Bangalore"]
    }
  },
  {
    uid: "user_06",
    username: "Amit",
    fullName: "Amit George",
    profilePhoto: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=500&auto=format&fit=crop&q=80",
    age: 30,
    gender: "Male",
    religion: "Christian",
    denomination: "Baptist",
    sabbathObservance: "Standard",
    prayerFrequency: "Daily",
    ministryInvolvement: "Regular Attendee",
    profession: "Tech Entrepreneur",
    education: "B.Tech Computer Science - IIT Bombay",
    location: "Ahmedabad",
    bio: "Building a SaaS startup. Passionate about innovation, squash, and church activities. Looking for an ambitious Christian woman to build a faith-centered home.",
    verifiedBadge: true,
    status: "approved",
    rejectionReason: "",
    flagReason: "",
    createdAt: new Date(Date.now() - 86400000 * 12),
    lifestyle: "Vegetarian, Non-smoker, Social drinker",
    interests: ["Squash", "Driving", "Tech innovation", "Philosophy", "Bible Fellowship"],
    familyDetails: "Baptist family. Father business owner, mother is a teacher. Two elder sisters married.",
    preferences: {
      minAge: 24,
      maxAge: 29,
      denominations: ["Baptist", "Protestant", "Methodist"],
      locations: ["Ahmedabad", "Mumbai", "Bangalore"]
    }
  },
  {
    uid: "user_07",
    username: "Sarah",
    fullName: "Sarah Matthew",
    profilePhoto: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=500&auto=format&fit=crop&q=80",
    age: 25,
    gender: "Female",
    religion: "Christian",
    denomination: "Methodist",
    sabbathObservance: "Low",
    prayerFrequency: "Weekly",
    ministryInvolvement: "Regular Attendee",
    profession: "Architect",
    education: "B.Arch from Jamia Millia Islamia",
    location: "Hyderabad",
    bio: "Architect who loves designing sustainable structures. Poetry, heritage walks, and weekly fellowship are my escapes. Looking for an intellectual Christian soul.",
    verifiedBadge: false,
    status: "pending",
    rejectionReason: "",
    flagReason: "",
    createdAt: new Date(Date.now() - 86400000 * 1),
    lifestyle: "Non-vegetarian, Non-smoker, Non-drinker",
    interests: ["Poetry", "Heritage walks", "Sketching", "Church activities"],
    familyDetails: "Methodist background. Father engineer, mother is a writer. One younger sister.",
    preferences: {
      minAge: 27,
      maxAge: 32,
      denominations: ["Methodist", "Protestant", "Anglican"],
      locations: ["Hyderabad", "Bangalore"]
    },
  },
  {
    uid: "user_08",
    username: "Rohan",
    fullName: "Rohan Kurian",
    profilePhoto: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=500&auto=format&fit=crop&q=80",
    age: 28,
    gender: "Male",
    religion: "Christian",
    denomination: "Orthodox",
    sabbathObservance: "Standard",
    prayerFrequency: "Daily",
    ministryInvolvement: "Youth Group",
    profession: "Data Scientist",
    education: "M.S. in Data Science - BITS Pilani",
    location: "Kolkata",
    bio: "Data geek who loves football, classic rock, and church youth meetings. Looking for an open-minded Christian partner with strong family values.",
    verifiedBadge: true,
    status: "approved",
    rejectionReason: "",
    flagReason: "",
    createdAt: new Date(Date.now() - 86400000 * 6),
    lifestyle: "Non-vegetarian, Non-smoker, Social drinker",
    interests: ["Football", "Classic rock", "Historical travel", "Data science", "Youth fellowship"],
    familyDetails: "Jacobite Orthodox family. Father retired Govt. officer, mother homemaker. One elder brother married.",
    preferences: {
      minAge: 23,
      maxAge: 28,
      denominations: ["Orthodox", "Catholic"],
      locations: ["Kolkata", "Bangalore", "Delhi"]
    }
  },
  {
    uid: "user_09",
    username: "Sneha",
    fullName: "Sneha John",
    profilePhoto: "https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?w=500&auto=format&fit=crop&q=80",
    age: 27,
    gender: "Female",
    religion: "Christian",
    denomination: "Catholic",
    sabbathObservance: "High",
    prayerFrequency: "Daily",
    ministryInvolvement: "Choir Member",
    profession: "Marketing Manager",
    education: "MBA - Symbiosis Pune",
    location: "Bangalore",
    bio: "Lively marketer and soprano singer in the church choir. I enjoy salsa dancing, painting, and weekend runs. Seeking a fun, career-oriented Christian man.",
    verifiedBadge: true,
    status: "approved",
    rejectionReason: "",
    flagReason: "",
    createdAt: new Date(Date.now() - 86400000 * 9),
    lifestyle: "Non-vegetarian, Non-smoker, Social drinker",
    interests: ["Salsa", "Painting", "Running", "Traveling", "Choir practice"],
    familyDetails: "Catholic family. Father retired army officer, mother runs an NGO. Elder sister married in US.",
    preferences: {
      minAge: 27,
      maxAge: 32,
      denominations: ["Catholic", "Anglican"],
      locations: ["Bangalore", "Hyderabad", "Pune"]
    }
  },
  {
    uid: "user_10",
    username: "Kabir",
    fullName: "Kabir Gonsalves",
    profilePhoto: "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=500&auto=format&fit=crop&q=80",
    age: 31,
    gender: "Male",
    religion: "Christian",
    denomination: "Catholic",
    sabbathObservance: "Standard",
    prayerFrequency: "Daily",
    ministryInvolvement: "Regular Attendee",
    profession: "Management Consultant",
    education: "B.Tech + MBA - ISB Hyderabad",
    location: "Pune",
    bio: "Work hard, worship sincerely. I love food, music festivals, and parish community work. Looking for an enthusiastic, independent Christian partner.",
    verifiedBadge: true,
    status: "approved",
    rejectionReason: "",
    flagReason: "",
    createdAt: new Date(Date.now() - 86400000 * 14),
    lifestyle: "Non-vegetarian, Non-smoker, Social drinker",
    interests: ["Cycling", "Music festivals", "Food reviews", "Traveling", "Parish fellowship"],
    familyDetails: "Catholic background. Father owns industry, mother is a counselor. Younger brother in business.",
    preferences: {
      minAge: 25,
      maxAge: 30,
      denominations: ["Catholic", "Orthodox"],
      locations: ["Pune", "Mumbai", "Bangalore"]
    }
  },
  {
    uid: "user_11",
    username: "Riya",
    fullName: "Riya Manuel",
    profilePhoto: "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=500&auto=format&fit=crop&q=80",
    age: 24,
    gender: "Female",
    religion: "Christian",
    denomination: "Pentecostal",
    sabbathObservance: "High",
    prayerFrequency: "Daily",
    ministryInvolvement: "Youth Group",
    profession: "Content Creator",
    education: "B.A. in English - St. Xavier's",
    location: "Kolkata",
    bio: "Digital content creator and photographer. Love books, cats, and active church fellowship. Looking for a spiritually strong partner who appreciates creativity.",
    verifiedBadge: false,
    status: "pending",
    rejectionReason: "",
    flagReason: "",
    createdAt: new Date(Date.now() - 86400000 * 4),
    lifestyle: "Non-vegetarian, Non-smoker, Social drinker",
    interests: ["Photography", "Old cafes", "Cats", "Indie films", "Bible trivia"],
    familyDetails: "Pentecostal family. Father is a college professor, mother is a housewife. Younger brother studying.",
    preferences: {
      minAge: 25,
      maxAge: 30,
      denominations: ["Pentecostal", "Baptist"],
      locations: ["Kolkata", "Mumbai"]
    },
  },
  {
    uid: "user_12",
    username: "Vikram",
    fullName: "Vikram Masih",
    profilePhoto: "https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?w=500&auto=format&fit=crop&q=80",
    age: 29,
    gender: "Male",
    religion: "Christian",
    denomination: "Protestant",
    sabbathObservance: "Low",
    prayerFrequency: "Occasionally",
    ministryInvolvement: "None",
    profession: "Executive Chef",
    education: "Degree in Culinary Arts - IHM",
    location: "Delhi",
    bio: "Passionate about cooking and plating. Believe in a simple personal relationship with God. Love driving, traveling, and listening to Christian hymns.",
    verifiedBadge: true,
    status: "approved",
    rejectionReason: "",
    flagReason: "",
    createdAt: new Date(Date.now() - 86400000 * 11),
    lifestyle: "Non-vegetarian, Non-smoker, Non-drinker",
    interests: ["Culinary arts", "Road trips", "Food history", "Classical music"],
    familyDetails: "Protestant family. Family owns restaurants in Delhi. Elder sister married in Canada.",
    preferences: {
      minAge: 23,
      maxAge: 28,
      denominations: ["Protestant", "Anglican", "Methodist"],
      locations: ["Delhi", "Chandigarh"]
    }
  },
  {
    uid: "user_13",
    username: "Neha",
    fullName: "Neha Abraham",
    profilePhoto: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=500&auto=format&fit=crop&q=80",
    age: 28,
    gender: "Female",
    religion: "Christian",
    denomination: "Baptist",
    sabbathObservance: "Standard",
    prayerFrequency: "Daily",
    ministryInvolvement: "Regular Attendee",
    profession: "HR Manager",
    education: "MBA in HR",
    location: "Bangalore",
    bio: "Optimistic HR professional. Love playing badminton, gardening, and volunteering at church charity drives. Seeking a gentle and responsible Christian life partner.",
    verifiedBadge: true,
    status: "approved",
    rejectionReason: "",
    flagReason: "",
    createdAt: new Date(Date.now() - 86400000 * 13),
    lifestyle: "Vegetarian, Non-smoker, Non-drinker",
    interests: ["Badminton", "Volunteering", "Animal rescue", "Gardening", "Sunday School helper"],
    familyDetails: "Baptist family. Father is an engineer, mother is a teacher. Single child.",
    preferences: {
      minAge: 28,
      maxAge: 33,
      denominations: ["Baptist", "Protestant"],
      locations: ["Bangalore", "Hyderabad", "Mumbai"]
    }
  },
  {
    uid: "user_14",
    username: "Arjun",
    fullName: "Arjun Koshy",
    profilePhoto: "https://images.unsplash.com/photo-1489980508314-941910ded1f4?w=500&auto=format&fit=crop&q=80",
    age: 27,
    gender: "Male",
    religion: "Christian",
    denomination: "Orthodox",
    sabbathObservance: "Standard",
    prayerFrequency: "Daily",
    ministryInvolvement: "Regular Attendee",
    profession: "Civil Engineer",
    education: "B.Tech in Civil Engineering - NIT",
    location: "Hyderabad",
    bio: "Working in real estate development. Love cricket, fitness, and playing Christian hymns on acoustic guitar. Looking for a warm, faith-oriented partner.",
    verifiedBadge: true,
    status: "approved",
    rejectionReason: "",
    flagReason: "",
    createdAt: new Date(Date.now() - 86400000 * 5),
    lifestyle: "Vegetarian, Non-smoker, Non-drinker",
    interests: ["Cricket", "Fitness", "Acoustic guitar", "Hiking", "Church fellowship"],
    familyDetails: "Orthodox family. Father is an architect in Hyderabad, mother is a home maker. Elder sister married.",
    preferences: {
      minAge: 23,
      maxAge: 28,
      denominations: ["Orthodox", "Catholic"],
      locations: ["Hyderabad", "Chennai", "Bangalore"]
    }
  },
  {
    uid: "user_15",
    username: "Zara",
    fullName: "Zara Paul",
    profilePhoto: "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=500&auto=format&fit=crop&q=80",
    age: 26,
    gender: "Female",
    religion: "Christian",
    denomination: "Anglican",
    sabbathObservance: "Low",
    prayerFrequency: "Weekly",
    ministryInvolvement: "None",
    profession: "Fashion Designer",
    education: "NIFT Delhi",
    location: "Mumbai",
    bio: "Fashion label owner in Mumbai. Passionate about design and modern art. Looking for a progressive Christian partner who respects creativity and hard work.",
    verifiedBadge: true,
    status: "approved",
    rejectionReason: "",
    flagReason: "",
    createdAt: new Date(Date.now() - 86400000 * 15),
    lifestyle: "Non-vegetarian, Non-smoker, Non-drinker",
    interests: ["Fashion design", "Modern art", "Coffee brewing", "Traveling"],
    familyDetails: "Anglican family. Father is a exporter, mother is a fashion editor. One elder brother settled in UK.",
    preferences: {
      minAge: 26,
      maxAge: 32,
      denominations: ["Anglican", "Methodist", "Protestant"],
      locations: ["Mumbai", "Delhi"]
    }
  },
  {
    uid: "user_16",
    username: "David",
    fullName: "David Miller",
    profilePhoto: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=500&auto=format&fit=crop&q=80",
    age: 30,
    gender: "Male",
    religion: "Christian",
    denomination: "Protestant",
    sabbathObservance: "High",
    prayerFrequency: "Daily",
    ministryInvolvement: "Active Leader",
    profession: "Wildlife Photographer",
    education: "Bachelor in Fine Arts - NYU",
    location: "Goa",
    bio: "Wildlife photographer who loves nature, scuba diving, and church fellowship. Seeking a Christian woman who is passionate about her work and loves the outdoors.",
    verifiedBadge: true,
    status: "approved",
    rejectionReason: "",
    flagReason: "",
    createdAt: new Date(Date.now() - 86400000 * 16),
    lifestyle: "Non-vegetarian, Non-smoker, Social drinker",
    interests: ["Photography", "Nature conservation", "Scuba diving", "Surfing", "Bible study leader"],
    familyDetails: "Protestant family based in Goa, run a beach resort. One younger sister married.",
    preferences: {
      minAge: 24,
      maxAge: 31,
      denominations: ["Protestant", "Baptist", "Catholic"],
      locations: ["Goa", "Mumbai", "Bangalore"]
    }
  }
];

const SEED_PREFERED_INTERESTS = {
  user_01: ["Violin", "Bible Study"],
  user_02: ["Hiking", "Christian podcasts"],
  user_03: ["Church choir", "Yoga"],
  user_04: ["Parish activities", "Chess"],
  user_05: ["Gospel Music", "Worship Leader"],
  user_06: ["Bible Fellowship", "Squash"],
  user_07: ["Poetry", "Church activities"],
  user_08: ["Youth fellowship", "Football"],
  user_09: ["Choir practice", "Salsa"],
  user_10: ["Parish fellowship", "Cycling"],
  user_11: ["Bible trivia", "Photography"],
  user_12: ["Classical music", "Culinary arts"],
  user_13: ["Sunday School helper", "Badminton"],
  user_14: ["Church fellowship", "Cricket"],
  user_15: ["Fashion design", "Traveling"],
  user_16: ["Bible study leader", "Scuba diving"]
};

const SEED_VERIFICATIONS = {
  user_01: {
    governmentIdType: "Aadhaar",
    governmentIdImage: "/test_aadhaar.png",
    extractedData: {
      extractedName: "Daisy D'Souza",
      extractedDOB: "21.08.2004",
      extractedGender: "Female",
      extractedIdNumber: "4321 8765 0987",
      ocrConfidence: 96,
      blurry: false,
      fakeSuspicion: false
    },
    verificationScore: 100,
    verificationStatus: "Verified Likely",
  },
  user_02: {
    governmentIdType: "Aadhaar",
    governmentIdImage: "https://images.unsplash.com/photo-1554774853-aae0a22c8aa4?w=500&auto=format&fit=crop&q=80",
    extractedData: {
      extractedName: "Johnathan Doez",
      extractedDOB: "18.04.1998",
      extractedGender: "Male",
      extractedIdNumber: "8765 4321 0987",
      ocrConfidence: 85,
      blurry: false,
      fakeSuspicion: false
    },
    verificationScore: 70,
    verificationStatus: "Needs Review",
  },
  user_03: {
    governmentIdType: "Aadhaar",
    governmentIdImage: "https://images.unsplash.com/photo-1554774853-aae0a22c8aa4?w=500&auto=format&fit=crop&q=80",
  },
  user_04: {
    governmentIdType: "PAN",
    governmentIdImage: "https://images.unsplash.com/photo-1578328819058-b69f3a3b0f6b?w=500&auto=format&fit=crop&q=80",
  },
  user_05: {
    governmentIdType: "Aadhaar",
    governmentIdImage: "https://images.unsplash.com/photo-1554774853-aae0a22c8aa4?w=500&auto=format&fit=crop&q=80",
  },
  user_06: {
    governmentIdType: "Passport",
    governmentIdImage: "https://images.unsplash.com/photo-1578328819058-b69f3a3b0f6b?w=500&auto=format&fit=crop&q=80",
  },
  user_07: {
    governmentIdType: "Aadhaar",
    governmentIdImage: "https://images.unsplash.com/photo-1554774853-aae0a22c8aa4?w=500&auto=format&fit=crop&q=80",
    extractedData: {
      extractedName: "S_r_h M_th_w",
      extractedDOB: "",
      extractedGender: "",
      extractedIdNumber: "1111 2222",
      ocrConfidence: 42,
      blurry: true,
      fakeSuspicion: true
    },
    verificationScore: 20,
    verificationStatus: "Suspicious Profile",
  },
  user_08: {
    governmentIdType: "Aadhaar",
    governmentIdImage: "https://images.unsplash.com/photo-1578328819058-b69f3a3b0f6b?w=500&auto=format&fit=crop&q=80",
  },
  user_09: {
    governmentIdType: "PAN",
    governmentIdImage: "https://images.unsplash.com/photo-1554774853-aae0a22c8aa4?w=500&auto=format&fit=crop&q=80",
  },
  user_10: {
    governmentIdType: "Passport",
    governmentIdImage: "https://images.unsplash.com/photo-1578328819058-b69f3a3b0f6b?w=500&auto=format&fit=crop&q=80",
  },
  user_11: {
    governmentIdType: "Aadhaar",
    governmentIdImage: "https://images.unsplash.com/photo-1554774853-aae0a22c8aa4?w=500&auto=format&fit=crop&q=80",
    extractedData: {
      extractedName: "Daisy D'Souza",
      extractedDOB: "21.08.2004",
      extractedGender: "Female",
      extractedIdNumber: "4321 8765 0987",
      ocrConfidence: 94,
      blurry: false,
      fakeSuspicion: true
    },
    verificationScore: 20,
    verificationStatus: "Suspicious Profile",
  },
  user_12: {
    governmentIdType: "Aadhaar",
    governmentIdImage: "https://images.unsplash.com/photo-1578328819058-b69f3a3b0f6b?w=500&auto=format&fit=crop&q=80",
  },
  user_13: {
    governmentIdType: "PAN",
    governmentIdImage: "https://images.unsplash.com/photo-1554774853-aae0a22c8aa4?w=500&auto=format&fit=crop&q=80",
  },
  user_14: {
    governmentIdType: "Aadhaar",
    governmentIdImage: "https://images.unsplash.com/photo-1578328819058-b69f3a3b0f6b?w=500&auto=format&fit=crop&q=80",
  },
  user_15: {
    governmentIdType: "Passport",
    governmentIdImage: "https://images.unsplash.com/photo-1554774853-aae0a22c8aa4?w=500&auto=format&fit=crop&q=80",
  },
  user_16: {
    governmentIdType: "Passport",
    governmentIdImage: "https://images.unsplash.com/photo-1578328819058-b69f3a3b0f6b?w=500&auto=format&fit=crop&q=80",
  }
};

// Initialize Mock DB state in sessionStorage (so it persists refreshes for a better demo UX,
// but respects "no local storage" rule of avoiding hard write-to-disks in localStorage)
let mockListeners = [];
const triggerMockListeners = () => {
  mockListeners.forEach(listener => listener());
};

const getMockStore = () => {
  const data = sessionStorage.getItem("single_pro_mock_db_v7");
  if (data) {
    return JSON.parse(data);
  }
  
  // Inject preferred interests into SEED_USERS
  const usersWithPrefInterests = SEED_USERS.map((user) => {
    const preferredInterests = SEED_PREFERED_INTERESTS[user.uid] || [];
    return {
      ...user,
      preferences: {
        ...user.preferences,
        interests: preferredInterests
      }
    };
  });

  const defaultStore = { 
    users: usersWithPrefInterests, 
    verifications: SEED_VERIFICATIONS,
    matches: [
      {
        id: "match_seed_01",
        user1Id: "user_01",
        user2Id: "user_02",
        compatibilityScore: 88,
        status: "accepted",
        creator: "admin",
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        updatedAt: new Date(Date.now() - 86400000 * 2).toISOString()
      },
      {
        id: "match_seed_02",
        user1Id: "user_01",
        user2Id: "user_04",
        compatibilityScore: 92,
        status: "accepted",
        creator: "admin",
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        updatedAt: new Date(Date.now() - 86400000).toISOString()
      },
      {
        id: "match_seed_03",
        user1Id: "user_03",
        user2Id: "user_06",
        compatibilityScore: 78,
        status: "accepted",
        creator: "user",
        createdAt: new Date(Date.now() - 3600000 * 10).toISOString(),
        updatedAt: new Date(Date.now() - 3600000 * 10).toISOString()
      },
      {
        id: "match_seed_04",
        user1Id: "user_05",
        user2Id: "user_06",
        compatibilityScore: 65,
        status: "rejected",
        creator: "user",
        createdAt: new Date(Date.now() - 3600000 * 8).toISOString(),
        updatedAt: new Date(Date.now() - 3600000 * 8).toISOString()
      },
      {
        id: "match_seed_05",
        user1Id: "user_01",
        user2Id: "user_06",
        compatibilityScore: 60,
        status: "blocked",
        creator: "user",
        createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
        updatedAt: new Date(Date.now() - 3600000 * 6).toISOString()
      },
      {
        id: "match_seed_06",
        user1Id: "user_03",
        user2Id: "user_02",
        compatibilityScore: 85,
        status: "accepted",
        creator: "admin",
        createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
        updatedAt: new Date(Date.now() - 3600000 * 4).toISOString()
      },
      {
        id: "match_seed_07",
        user1Id: "user_05",
        user2Id: "user_04",
        compatibilityScore: 70,
        status: "rejected",
        creator: "admin",
        createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
        updatedAt: new Date(Date.now() - 3600000 * 2).toISOString()
      }
    ], 
    reports: [
      {
        id: "report_01",
        reporterId: "user_03", // Priya D'Cruz
        reportedId: "user_04", // Rahul Thomas
        reason: "Sending commercial advertising and spamming messages inside matches channel.",
        status: "pending",
        createdAt: new Date(Date.now() - 3600000 * 2).toISOString()
      },
      {
        id: "report_02",
        reporterId: "user_01", // Daisy D'Souza
        reportedId: "user_06", // Amit George
        reason: "Using a fake profile picture and behaving inappropriately in chat threads.",
        status: "pending",
        createdAt: new Date(Date.now() - 3600000 * 5).toISOString()
      }
    ],
    messages: [
      {
        id: "msg_seed_01",
        chatId: "user_01",
        senderId: "user_01",
        text: "Hi Admin, I uploaded my passport. When will my profile be verified?",
        timestamp: new Date(Date.now() - 3600000 * 4).toISOString()
      },
      {
        id: "msg_seed_02",
        chatId: "user_01",
        senderId: "admin",
        text: "Hello Daisy, we are currently reviewing your documents. It should be approved shortly.",
        timestamp: new Date(Date.now() - 3600000 * 3).toISOString()
      },
      {
        id: "msg_seed_03",
        chatId: "user_01",
        senderId: "user_01",
        text: "Thank you so much!",
        timestamp: new Date(Date.now() - 3600000 * 2).toISOString()
      },
      {
        id: "msg_seed_04",
        chatId: "user_02",
        senderId: "user_02",
        text: "Hi, I am not seeing any matches in Bangalore today. Could you check?",
        timestamp: new Date(Date.now() - 3600000 * 24).toISOString()
      },
      {
        id: "msg_seed_05",
        chatId: "user_02",
        senderId: "admin",
        text: "Hello John, we will review your parameters and expand your matching pool today.",
        timestamp: new Date(Date.now() - 3600000 * 20).toISOString()
      }
    ],
    notifications: [
      { id: "notif_01", text: "New verification request from Daisy", time: new Date().toISOString() },
      { id: "notif_02", text: "Profile registered by John Doe", time: new Date(Date.now() - 3600000).toISOString() }
    ]
  };
  sessionStorage.setItem("single_pro_mock_db_v7", JSON.stringify(defaultStore));
  return defaultStore;
};

const saveMockStore = (store) => {
  sessionStorage.setItem("single_pro_mock_db_v7", JSON.stringify(store));
  triggerMockListeners();
};

// AI Compatibility Calculator for Christian Matrimony
// AI Compatibility Calculator for Christian Matrimony (100 points max)
export const calculateCompatibility = (user1, user2) => {
  if (!user1 || !user2) return 0;
  
  let score = 0;

  const u1 = user1;
  const u2 = user2;

  // Extract normalized preferences
  const extractPrefs = (u) => {
    if (!u) return {};
    const p = u.preferences || {};
    return {
      minAge: u.prefMinAge !== undefined ? u.prefMinAge : p.minAge,
      maxAge: u.prefMaxAge !== undefined ? u.prefMaxAge : p.maxAge,
      minHeight: u.prefMinHeight !== undefined ? u.prefMinHeight : p.minHeight,
      maxHeight: u.prefMaxHeight !== undefined ? u.prefMaxHeight : p.maxHeight,
      faithLevel: u.partnerFaithLevel !== undefined ? u.partnerFaithLevel : p.faithLevel,
      education: u.partnerEducationPreference !== undefined ? u.partnerEducationPreference : p.education,
      childrenPreference: u.childrenPreference !== undefined ? u.childrenPreference : p.childrenPreference,
      acceptableMaritalStatus: u.acceptableMaritalStatus !== undefined ? u.acceptableMaritalStatus : p.acceptableMaritalStatus,
      denominations: p.denominations || [],
      locations: p.locations || [],
      interests: p.interests || []
    };
  };

  const parseHeightCm = (hStr) => {
    if (!hStr) return null;
    const match = hStr.match(/(\d+)\s*cm/);
    if (match) return parseInt(match[1], 10);
    const num = parseInt(hStr, 10);
    if (!isNaN(num)) return num;
    return null;
  };

  const normalizeMaritalStatus = (status) => {
    if (!status) return "Never Married";
    const s = status.toLowerCase();
    if (s.includes("unmarried") || s.includes("single") || s.includes("never")) return "Never Married";
    if (s.includes("divorce")) return "Divorced";
    if (s.includes("widow")) return "Widowed";
    if (s.includes("separate")) return "Separated";
    return "Never Married";
  };

  const u1Prefs = extractPrefs(u1);
  const u2Prefs = extractPrefs(u2);

  // --- 1. AGE COMPATIBILITY (15 points max, 7.5 points per direction) ---
  const u2Age = parseInt(u2.age, 10);
  if (!isNaN(u2Age)) {
    const minAge = parseInt(u1Prefs.minAge, 10) || 18;
    const maxAge = parseInt(u1Prefs.maxAge, 10) || 100;
    if (u2Age >= minAge && u2Age <= maxAge) {
      score += 7.5;
    } else {
      const dev = Math.min(u2Age < minAge ? minAge - u2Age : u2Age - maxAge, 5);
      score += Math.max(0, 7.5 - dev * 1.5);
    }
  } else {
    score += 4;
  }

  const u1Age = parseInt(u1.age, 10);
  if (!isNaN(u1Age)) {
    const minAge = parseInt(u2Prefs.minAge, 10) || 18;
    const maxAge = parseInt(u2Prefs.maxAge, 10) || 100;
    if (u1Age >= minAge && u1Age <= maxAge) {
      score += 7.5;
    } else {
      const dev = Math.min(u1Age < minAge ? minAge - u1Age : u1Age - maxAge, 5);
      score += Math.max(0, 7.5 - dev * 1.5);
    }
  } else {
    score += 4;
  }

  // --- 2. DENOMINATION COMPATIBILITY (15 points max, 7.5 points per direction) ---
  if (u1Prefs.denominations && u1Prefs.denominations.length > 0) {
    if (u1Prefs.denominations.includes(u2.denomination)) {
      score += 7.5;
    } else if (u1.denomination === u2.denomination) {
      score += 5;
    } else {
      score += 2;
    }
  } else {
    if (u1.denomination === u2.denomination) score += 7.5;
    else score += 4;
  }

  if (u2Prefs.denominations && u2Prefs.denominations.length > 0) {
    if (u2Prefs.denominations.includes(u1.denomination)) {
      score += 7.5;
    } else if (u1.denomination === u2.denomination) {
      score += 5;
    } else {
      score += 2;
    }
  } else {
    if (u1.denomination === u2.denomination) score += 7.5;
    else score += 4;
  }

  // --- 3. LOCATION COMPATIBILITY (15 points max, 7.5 points per direction) ---
  if (u1Prefs.locations && u1Prefs.locations.length > 0) {
    if (u1Prefs.locations.includes(u2.location)) {
      score += 7.5;
    } else if (u1.location === u2.location) {
      score += 5.5;
    } else {
      score += 1.5;
    }
  } else {
    if (u1.location === u2.location) score += 7.5;
    else score += 3;
  }

  if (u2Prefs.locations && u2Prefs.locations.length > 0) {
    if (u2Prefs.locations.includes(u1.location)) {
      score += 7.5;
    } else if (u1.location === u2.location) {
      score += 5.5;
    } else {
      score += 1.5;
    }
  } else {
    if (u1.location === u2.location) score += 7.5;
    else score += 3;
  }

  // --- 4. INTERESTS COMPATIBILITY (15 points max, 7.5 points per direction) ---
  const u2Interests = u2.interests || [];
  if (u1Prefs.interests && u1Prefs.interests.length > 0) {
    const matched = u1Prefs.interests.filter(pref => 
      u2Interests.some(ci => ci.toLowerCase() === pref.toLowerCase())
    ).length;
    const ratio = matched / u1Prefs.interests.length;
    score += ratio * 7.5;
  } else {
    const u1Interests = u1.interests || [];
    const shared = u1Interests.filter(i => u2Interests.includes(i)).length;
    score += Math.min(7.5, shared * 2.5);
  }

  const u1Interests = u1.interests || [];
  if (u2Prefs.interests && u2Prefs.interests.length > 0) {
    const matched = u2Prefs.interests.filter(pref => 
      u1Interests.some(ci => ci.toLowerCase() === pref.toLowerCase())
    ).length;
    const ratio = matched / u2Prefs.interests.length;
    score += ratio * 7.5;
  } else {
    const shared = u1Interests.filter(i => u2Interests.includes(i)).length;
    score += Math.min(7.5, shared * 2.5);
  }

  // --- 5. HEIGHT COMPATIBILITY (10 points max, 5 points per direction) ---
  const matchHeight = (prefs, actualHeight) => {
    const minH = parseHeightCm(prefs.minHeight);
    const maxH = parseHeightCm(prefs.maxHeight);
    const actH = parseHeightCm(actualHeight);
    if (!actH) return 2.5;
    if (!minH && !maxH) return 5;
    if (minH && actH < minH) {
      const dev = Math.min(minH - actH, 10);
      return Math.max(0, 5 - dev * 0.5);
    }
    if (maxH && actH > maxH) {
      const dev = Math.min(actH - maxH, 10);
      return Math.max(0, 5 - dev * 0.5);
    }
    return 5;
  };
  score += matchHeight(u1Prefs, u2.height);
  score += matchHeight(u2Prefs, u1.height);

  // --- 6. FAITH REQUIREMENT COMPATIBILITY (10 points max, 5 points per direction) ---
  const matchFaith = (prefs, actualBaptized) => {
    const level = prefs.faithLevel || "Open";
    const bap = actualBaptized || "No";
    if (level === "Must be SDA") {
      return bap === "Yes" ? 5 : bap === "In Process" ? 2.5 : 0;
    } else if (level === "Preferred SDA") {
      return bap === "Yes" ? 5 : bap === "In Process" ? 4 : 2;
    }
    return 5;
  };
  score += matchFaith(u1Prefs, u2.baptizedSdaMember);
  score += matchFaith(u2Prefs, u1.baptizedSdaMember);

  // --- 7. EDUCATION COMPATIBILITY (10 points max, 5 points per direction) ---
  const eduTiers = {
    "Doctorate in Theology": 4,
    "Masters Degree": 3,
    "Bachelors Degree": 2,
    "Associate / Diploma": 1
  };
  const matchEducation = (prefs, actualEdu) => {
    const prefEdu = prefs.education || "Any";
    if (prefEdu === "Any") return 5;
    const prefRank = eduTiers[prefEdu] || 0;
    const actRank = eduTiers[actualEdu] || 0;
    if (actRank >= prefRank) return 5;
    return Math.max(1, 5 - (prefRank - actRank) * 1.5);
  };
  score += matchEducation(u1Prefs, u2.highestEducation);
  score += matchEducation(u2Prefs, u1.highestEducation);

  // --- 8. CHILDREN & MARITAL STATUS COMPATIBILITY (10 points max, 5 points per direction) ---
  const matchChildrenAndMarital = (prefs, actualMarital, actualKidsPref) => {
    let subscore = 0;
    // Marital Status (2.5 pts)
    const allowedStatuses = prefs.acceptableMaritalStatus || [];
    if (allowedStatuses.length === 0) {
      subscore += 2.5;
    } else {
      const normalizedAct = normalizeMaritalStatus(actualMarital);
      const isAllowed = allowedStatuses.map(s => normalizeMaritalStatus(s)).includes(normalizedAct);
      subscore += isAllowed ? 2.5 : 0.5;
    }
    // Children Pref (2.5 pts)
    const prefKids = prefs.childrenPreference || "Open";
    const actKids = actualKidsPref || "Open";
    if (prefKids === "Open" || actKids === "Open") {
      subscore += 2.5;
    } else if (prefKids === actKids) {
      subscore += 2.5;
    } else {
      subscore += 0.5;
    }
    return subscore;
  };
  score += matchChildrenAndMarital(u1Prefs, u2.maritalStatus, u2.childrenPreference);
  score += matchChildrenAndMarital(u2Prefs, u1.maritalStatus, u1.childrenPreference);

  return Math.min(100, Math.max(0, Math.round(score)));
};

// Helper: Merge profiles (plural), profile (singular), and users collections case-insensitively by fullName
const mergeLists = (profilesList, profileList, usersList) => {
  const profiles = [...profilesList];
  profileList.forEach(doc => {
    if (!profiles.some(p => p.id === doc.id)) {
      profiles.push(doc);
    }
  });

  const users = [...usersList];
  const unifiedList = [];
  const matchedUserIds = new Set();
  const matchedProfileIds = new Set();

  const parseArray = (val) => {
    if (Array.isArray(val)) return val;
    if (typeof val === "string") {
      if (!val.trim()) return [];
      return val.split(",").map(s => s.trim()).filter(Boolean);
    }
    return [];
  };

  const parsePref = (p, u, key, isArray = false) => {
    let val = undefined;
    if (p.preferences && p.preferences[key] !== undefined) {
      val = p.preferences[key];
    } else if (u && u.preferences && u.preferences[key] !== undefined) {
      val = u.preferences[key];
    }
    
    if (val === undefined) {
      if (key === "denominations") {
        val = p.prefDenomination || (u && u.prefDenomination) || p.denominations || (u && u.denominations);
      } else if (key === "locations") {
        val = p.workLocation || (u && u.workLocation) || p.locations || (u && u.locations);
      } else if (key === "minAge") {
        val = p.prefMinAge || (u && u.prefMinAge) || p.minAge || (u && u.minAge);
      } else if (key === "maxAge") {
        val = p.prefMaxAge || (u && u.prefMaxAge) || p.maxAge || (u && u.maxAge);
      } else {
        val = p[key] || (u && u[key]);
      }
    }
    
    if (isArray) {
      return parseArray(val);
    }
    return val;
  };

  // Match profiles with users
  for (const p of profiles) {
    const pName = (p.fullName || "").toLowerCase().trim();
    
    // Find matching user document
    const u = users.find(user => 
      user.id === p.id || 
      (user.fullName || "").toLowerCase().trim() === pName
    );

    if (u) {
      matchedUserIds.add(u.id);
      matchedProfileIds.add(p.id);
      
      const gender = (p.gender || u.gender || "").toLowerCase();
      const defaultPhoto = gender.startsWith("f")
        ? "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150"
        : "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150";

      const profilePhoto = p.image || u.photoURL || p.profilePhoto || u.profilePhoto || defaultPhoto;
      
      const merged = {
        ...u,
        ...p,
        uid: u.id || p.id,
        profilePhoto,
        image: profilePhoto,
        photoURL: profilePhoto,
        profileCompleted: u.profileCompleted !== undefined ? u.profileCompleted : true,
        bio: p.aboutMe || p.bio || u.aboutMe || u.bio || "",
        aboutMe: p.aboutMe || p.bio || u.aboutMe || u.bio || "",
        profession: u.occupation || p.occupation || u.profession || p.profession || "",
        occupation: u.occupation || p.occupation || u.profession || p.profession || "",
        status: (p.status || u.status || "pending").trim().toLowerCase(),
        verifiedBadge: p.verifiedBadge !== undefined ? p.verifiedBadge : (u.verifiedBadge !== undefined ? u.verifiedBadge : false),
        interests: parseArray(p.interests || u.interests),
        preferences: {
          ...(p.preferences || u.preferences || {}),
          minAge: parsePref(p, u, "minAge") || 18,
          maxAge: parsePref(p, u, "maxAge") || 100,
          denominations: parsePref(p, u, "denominations", true),
          locations: parsePref(p, u, "locations", true),
          interests: parsePref(p, u, "interests", true),
          prefMinAge: parsePref(p, u, "minAge") || 18,
          prefMaxAge: parsePref(p, u, "maxAge") || 100,
          prefDenomination: parsePref(p, u, "denominations", true),
          workLocation: parsePref(p, u, "locations", true),
          prefDivision: parsePref(p, u, "prefDivision"),
          acceptableMaritalStatus: parsePref(p, u, "acceptableMaritalStatus", true),
          partnerFaithLevel: parsePref(p, u, "partnerFaithLevel")
        }
      };
      unifiedList.push(merged);
    }
  }

  // Add unmatched profiles
  for (const p of profiles) {
    if (!matchedProfileIds.has(p.id)) {
      const gender = (p.gender || "").toLowerCase();
      const defaultPhoto = gender.startsWith("f")
        ? "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150"
        : "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150";

      const profilePhoto = p.image || p.profilePhoto || defaultPhoto;
      
      unifiedList.push({
        ...p,
        uid: p.id,
        profilePhoto,
        image: profilePhoto,
        photoURL: profilePhoto,
        profileCompleted: p.profileCompleted !== undefined ? p.profileCompleted : true,
        bio: p.aboutMe || p.bio || "",
        aboutMe: p.aboutMe || p.bio || "",
        profession: p.occupation || p.profession || "",
        occupation: p.occupation || p.profession || "",
        status: (p.status || "pending").trim().toLowerCase(),
        verifiedBadge: p.verifiedBadge || false,
        interests: parseArray(p.interests),
        preferences: {
          ...(p.preferences || {}),
          minAge: parsePref(p, {}, "minAge") || 18,
          maxAge: parsePref(p, {}, "maxAge") || 100,
          denominations: parsePref(p, {}, "denominations", true),
          locations: parsePref(p, {}, "locations", true),
          interests: parsePref(p, {}, "interests", true),
          prefMinAge: parsePref(p, {}, "minAge") || 18,
          prefMaxAge: parsePref(p, {}, "maxAge") || 100,
          prefDenomination: parsePref(p, {}, "denominations", true),
          workLocation: parsePref(p, {}, "locations", true),
          prefDivision: parsePref(p, {}, "prefDivision"),
          acceptableMaritalStatus: parsePref(p, {}, "acceptableMaritalStatus", true),
          partnerFaithLevel: parsePref(p, {}, "partnerFaithLevel")
        }
      });
    }
  }

  // Add unmatched users
  for (const u of users) {
    if (!matchedUserIds.has(u.id)) {
      const gender = (u.gender || "").toLowerCase();
      const defaultPhoto = gender.startsWith("f")
        ? "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150"
        : "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150";

      const profilePhoto = u.photoURL || u.profilePhoto || defaultPhoto;
      
      unifiedList.push({
        ...u,
        uid: u.id,
        profilePhoto,
        image: profilePhoto,
        photoURL: profilePhoto,
        profileCompleted: u.profileCompleted !== undefined ? u.profileCompleted : false,
        bio: u.aboutMe || u.bio || "",
        aboutMe: u.aboutMe || u.bio || "",
        profession: u.occupation || u.profession || "",
        occupation: u.occupation || u.profession || "",
        status: (u.status || "pending").trim().toLowerCase(),
        verifiedBadge: u.verifiedBadge || false,
        interests: parseArray(u.interests),
        preferences: {
          ...(u.preferences || {}),
          minAge: parsePref({}, u, "minAge") || 18,
          maxAge: parsePref({}, u, "maxAge") || 100,
          denominations: parsePref({}, u, "denominations", true),
          locations: parsePref({}, u, "locations", true),
          interests: parsePref({}, u, "interests", true),
          prefMinAge: parsePref({}, u, "minAge") || 18,
          prefMaxAge: parsePref({}, u, "maxAge") || 100,
          prefDenomination: parsePref({}, u, "denominations", true),
          workLocation: parsePref({}, u, "locations", true),
          prefDivision: parsePref({}, u, "prefDivision"),
          acceptableMaritalStatus: parsePref({}, u, "acceptableMaritalStatus", true),
          partnerFaithLevel: parsePref({}, u, "partnerFaithLevel")
        }
      });
    }
  }

  const uniqueList = [];
  const seenUids = new Set();
  for (const item of unifiedList) {
    if (item.uid && !seenUids.has(item.uid)) {
      seenUids.add(item.uid);
      uniqueList.push(item);
    }
  }
  return uniqueList;
};

// Helper: Resolve possibly corrupted/internal UID to the actual Firestore document ID (UID)
const resolveRealUid = async (uid) => {
  if (isMockMode) return uid;
  if (!uid) return uid;
  // Bypass slow sequential lookups if the UID is already a standard 28-character Firebase UID
  if (typeof uid === "string" && uid.length === 28 && /^[a-zA-Z0-9]+$/.test(uid)) {
    return uid;
  }
  try {
    // 1. Try if profiles/uid exists and has a fullName (which means it's a real profile doc)
    const pSnap = await getDoc(doc(db, "profiles", uid));
    if (pSnap.exists() && pSnap.data().fullName) {
      const uSnap = await getDoc(doc(db, "users", uid));
      if (uSnap.exists()) {
        return uid;
      }

      // If it exists in profiles but NOT in users directly, check if the inner 'id' field is a real user ID
      const pData = pSnap.data();
      if (pData.id && pData.id !== uid) {
        const uSnapInner = await getDoc(doc(db, "users", pData.id));
        if (uSnapInner.exists()) {
          console.log(`Resolved via inner id field: ${uid} -> ${pData.id}`);
          return pData.id;
        }
      }

      // Search users collection for fullName match
      const pName = pData.fullName;
      if (pName) {
        const qUsers = query(collection(db, "users"), where("fullName", "==", pName));
        const uSnapList = await getDocs(qUsers);
        if (!uSnapList.empty) {
          const matchedUid = uSnapList.docs[0].id;
          console.log(`Resolved orphaned profile ID: ${uid} (Name: ${pName}) to real User ID: ${matchedUid}`);
          return matchedUid;
        }
      }
      return uid;
    }
    
    // 2. Try if users/uid exists and has a fullName or email
    const uSnap = await getDoc(doc(db, "users", uid));
    if (uSnap.exists() && (uSnap.data().fullName || uSnap.data().email)) {
      return uid;
    }
    
    // 3. Search profiles collection for doc where data.id == uid
    const q1 = query(collection(db, "profiles"), where("id", "==", uid));
    const snap1 = await getDocs(q1);
    if (!snap1.empty) {
      const foundRealUid = snap1.docs[0].id;
      console.log(`Resolved corrupted UID: ${uid} via id-query to real UID: ${foundRealUid}`);
      return foundRealUid;
    }

    // 4. Search profiles collection for doc where data.uid == uid
    const q2 = query(collection(db, "profiles"), where("uid", "==", uid));
    const snap2 = await getDocs(q2);
    if (!snap2.empty) {
      const foundRealUid = snap2.docs[0].id;
      console.log(`Resolved corrupted UID: ${uid} via uid-query to real UID: ${foundRealUid}`);
      return foundRealUid;
    }

    // 5. Search profiles collection for doc where data.userId == uid
    const q3 = query(collection(db, "profiles"), where("userId", "==", uid));
    const snap3 = await getDocs(q3);
    if (!snap3.empty) {
      const foundRealUid = snap3.docs[0].id;
      console.log(`Resolved corrupted UID: ${uid} via userId-query to real UID: ${foundRealUid}`);
      return foundRealUid;
    }
  } catch (e) {
    console.error("Error resolving real UID:", e);
  }
  return uid;
};

// Helper: Get correct docRef for profiles collection
const getProfileDocRef = async (uid) => {
  const realUid = await resolveRealUid(uid);
  const docRef = doc(db, "profiles", realUid);
  // Bypass slow sequential lookups and full collection downloads if UID is a standard 28-character Firebase Auth UID
  if (typeof realUid === "string" && realUid.length === 28 && /^[a-zA-Z0-9]+$/.test(realUid)) {
    return docRef;
  }
  try {
    const pDoc = await getDoc(docRef);
    if (pDoc.exists()) {
      return docRef;
    }
    // If profiles/realUid doesn't exist, we check users/realUid to get the fullName
    const userDocRef = doc(db, "users", realUid);
    const uDoc = await getDoc(userDocRef);
    if (uDoc.exists()) {
      const uData = uDoc.data();
      const pName = (uData.fullName || "").toLowerCase().trim();
      if (pName) {
        const snap = await getDocs(collection(db, "profiles"));
        let matchedId = null;
        snap.forEach(d => {
          if ((d.data().fullName || "").toLowerCase().trim() === pName) {
            matchedId = d.id;
          }
        });
        if (matchedId) {
          return doc(db, "profiles", matchedId);
        }
      }
    }
  } catch (e) {
    console.error("Error resolving profile doc ref:", e);
  }
  return docRef;
};

// Database Service Interface
const getCleanStatus = (statusVal) => (statusVal || "").trim().toLowerCase();

export const DatabaseService = {
  // --- REAL-TIME SUBSCRIPTIONS ---

  subscribePendingUsers(callback) {
    if (isMockMode) {
      const run = () => {
        const store = getMockStore();
        const pending = store.users.filter(u => {
          const s = getCleanStatus(u.status);
          const hasCompletedProfile = u.profileCompleted !== false;
          return (s === "pending" || s === "requested") && hasCompletedProfile;
        });
        const merged = pending.map(u => {
          const verData = (store.verifications || {})[u.uid] || {};
          return { ...u, ...verData };
        });
        callback(merged);
      };
      run();
      const listener = () => run();
      mockListeners.push(listener);
      return () => {
        mockListeners = mockListeners.filter(l => l !== listener);
      };
    } else {
      let profilesList = [];
      let profileList = [];
      let usersList = [];
      let verificationsMap = {};
      let unsubVerifications = null;

      const notify = () => {
        const unified = mergeLists(profilesList, profileList, usersList);
        const pending = unified.filter(u => {
          const s = getCleanStatus(u.status);
          const hasCompletedProfile = u.profileCompleted === true;
          return (s === "pending" || s === "requested") && hasCompletedProfile;
        });
        // Merge verifications data (so admin can see the user-submitted Aadhaar link)
        const merged = pending.map(u => {
          const verData = verificationsMap[u.uid] || {};
          return { ...u, ...verData };
        });
        callback(merged);
      };

      const unsub1 = onSnapshot(collection(db, "profiles"), (snap) => {
        profilesList = [];
        snap.forEach(doc => profilesList.push({ ...doc.data(), id: doc.id }));
        notify();
      });

      const unsub2 = onSnapshot(collection(db, "profile"), (snap) => {
        profileList = [];
        snap.forEach(doc => profileList.push({ ...doc.data(), id: doc.id }));
        notify();
      });

      const unsub3 = onSnapshot(collection(db, "users"), (snap) => {
        usersList = [];
        snap.forEach(doc => usersList.push({ ...doc.data(), id: doc.id }));

        if (!unsubVerifications) {
          unsubVerifications = onSnapshot(collection(db, "verifications"), (verSnap) => {
            verificationsMap = {};
            verSnap.forEach(d => { verificationsMap[d.id] = d.data(); });
            notify();
          });
        } else {
          notify();
        }
      });

      return () => {
        unsub1();
        unsub2();
        unsub3();
        if (unsubVerifications) unsubVerifications();
      };
    }
  },


  subscribeUnverifiedUsers(callback) {
    if (isMockMode) {
      const run = () => {
        const store = getMockStore();
        
        let changed = false;
        const merged = [];
        
        for (const u of store.users) {
          if (getCleanStatus(u.status) !== "approved") continue;
          
          const verData = (store.verifications || {})[u.uid];
          const needsVerification = u.verifiedBadge === false || !!u.governmentIdImage || (verData && verData.verificationStatus === "Needs Review");
          
          if (needsVerification) {
            if (verData) {
              merged.push({
                ...u,
                ...verData,
                governmentIdImage: u.governmentIdImage || verData.governmentIdImage || "",
                governmentIdType: u.governmentIdType || verData.governmentIdType || "Aadhaar"
              });
            } else {
              if (u.verifiedBadge === false || u.governmentIdImage) {
                if (!store.verifications) store.verifications = {};
                store.verifications[u.uid] = {
                  governmentIdImage: u.governmentIdImage || "",
                  governmentIdType: u.governmentIdType || "Aadhaar",
                  verificationStatus: "Needs Review",
                  verificationScore: 0,
                  extractedData: null
                };
                changed = true;
              }
            }
          }
        }
        
        if (changed) {
          saveMockStore(store);
          setTimeout(() => triggerMockListeners(), 0);
        } else {
          callback(merged);
        }
      };
      
      run();
      const listener = () => run();
      mockListeners.push(listener);
      return () => {
        mockListeners = mockListeners.filter(l => l !== listener);
      };
    } else {
      let profilesList = [];
      let profileList = [];
      let usersList = [];
      let verificationsMap = {};
      let unsubVerifications = null;

      const notify = () => {
        const unified = mergeLists(profilesList, profileList, usersList);
        
        const merged = [];
        
        for (const u of unified) {
          if (getCleanStatus(u.status) !== "approved") continue;

          const verData = verificationsMap[u.uid];
          const needsVerification = u.verifiedBadge === false || !!u.governmentIdImage || (verData && verData.verificationStatus === "Needs Review");
          
          if (needsVerification) {
            if (verData) {
              merged.push({
                ...u,
                ...verData,
                governmentIdImage: u.governmentIdImage || verData.governmentIdImage || "",
                governmentIdType: u.governmentIdType || verData.governmentIdType || "Aadhaar"
              });
            } else {
              merged.push({
                ...u,
                governmentIdImage: u.governmentIdImage || "",
                governmentIdType: u.governmentIdType || "Aadhaar",
                verificationStatus: "Needs Review",
                verificationScore: 0,
                extractedData: null
              });
            }
          }
        }
        
        callback(merged);
      };

      const unsub1 = onSnapshot(collection(db, "profiles"), (snap) => {
        profilesList = [];
        snap.forEach(doc => profilesList.push({ ...doc.data(), id: doc.id }));
        notify();
      });

      const unsub2 = onSnapshot(collection(db, "profile"), (snap) => {
        profileList = [];
        snap.forEach(doc => profileList.push({ ...doc.data(), id: doc.id }));
        notify();
      });

      const unsubUsers = onSnapshot(collection(db, "users"), (snap) => {
        usersList = [];
        snap.forEach(doc => usersList.push({ ...doc.data(), id: doc.id }));

        if (!unsubVerifications) {
          unsubVerifications = onSnapshot(collection(db, "verifications"), (verSnapshot) => {
            verificationsMap = {};
            verSnapshot.forEach((doc) => {
              verificationsMap[doc.id] = doc.data();
            });
            notify();
          }, (err) => {
            console.error("Verifications collection subscription error:", err);
          });
        } else {
          notify();
        }
      });

      return () => {
        unsub1();
        unsub2();
        unsubUsers();
        if (unsubVerifications) unsubVerifications();
      };
    }
  },

  subscribeApprovedAndVerifiedUsers(callback) {
    if (isMockMode) {
      const run = () => {
        const store = getMockStore();
        callback(store.users.filter(u => getCleanStatus(u.status) === "approved" && u.verifiedBadge === true));
      };
      run();
      const listener = () => run();
      mockListeners.push(listener);
      return () => {
        mockListeners = mockListeners.filter(l => l !== listener);
      };
    } else {
      let profilesList = [];
      let profileList = [];
      let usersList = [];

      const notify = () => {
        const unified = mergeLists(profilesList, profileList, usersList);
        callback(unified.filter(u => getCleanStatus(u.status) === "approved" && u.verifiedBadge === true));
      };

      const unsub1 = onSnapshot(collection(db, "profiles"), (snap) => {
        profilesList = [];
        snap.forEach(doc => profilesList.push({ ...doc.data(), id: doc.id }));
        notify();
      });

      const unsub2 = onSnapshot(collection(db, "profile"), (snap) => {
        profileList = [];
        snap.forEach(doc => profileList.push({ ...doc.data(), id: doc.id }));
        notify();
      });

      const unsub3 = onSnapshot(collection(db, "users"), (snap) => {
        usersList = [];
        snap.forEach(doc => usersList.push({ ...doc.data(), id: doc.id }));
        notify();
      });

      return () => {
        unsub1();
        unsub2();
        unsub3();
      };
    }
  },

  subscribeVerifiedUsers(callback) {
    if (isMockMode) {
      const run = () => {
        const store = getMockStore();
        callback(store.users.filter(u => u.verifiedBadge === true));
      };
      run();
      const listener = () => run();
      mockListeners.push(listener);
      return () => {
        mockListeners = mockListeners.filter(l => l !== listener);
      };
    } else {
      let profilesList = [];
      let profileList = [];
      let usersList = [];

      const notify = () => {
        const unified = mergeLists(profilesList, profileList, usersList);
        callback(unified.filter(u => u.verifiedBadge === true));
      };

      const unsub1 = onSnapshot(collection(db, "profiles"), (snap) => {
        profilesList = [];
        snap.forEach(doc => profilesList.push({ ...doc.data(), id: doc.id }));
        notify();
      });

      const unsub2 = onSnapshot(collection(db, "profile"), (snap) => {
        profileList = [];
        snap.forEach(doc => profileList.push({ ...doc.data(), id: doc.id }));
        notify();
      });

      const unsub3 = onSnapshot(collection(db, "users"), (snap) => {
        usersList = [];
        snap.forEach(doc => usersList.push({ ...doc.data(), id: doc.id }));
        notify();
      });

      return () => {
        unsub1();
        unsub2();
        unsub3();
      };
    }
  },

  subscribeAllUsers(callback) {
    if (isMockMode) {
      const run = () => {
        const store = getMockStore();
        callback(store.users);
      };
      run();
      const listener = () => run();
      mockListeners.push(listener);
      return () => {
        mockListeners = mockListeners.filter(l => l !== listener);
      };
    } else {
      let profilesList = [];
      let profileList = [];
      let usersList = [];

      const notify = () => {
        const unified = mergeLists(profilesList, profileList, usersList);
        callback(unified);
      };

      const unsub1 = onSnapshot(collection(db, "profiles"), (snap) => {
        profilesList = [];
        snap.forEach(doc => profilesList.push({ ...doc.data(), id: doc.id }));
        notify();
      }, (err) => {
        console.warn("Failed to subscribe to 'profiles' collection:", err);
        notify();
      });

      const unsub2 = onSnapshot(collection(db, "profile"), (snap) => {
        profileList = [];
        snap.forEach(doc => profileList.push({ ...doc.data(), id: doc.id }));
        notify();
      }, (err) => {
        console.warn("Failed to subscribe to 'profile' (singular) collection:", err);
        notify();
      });

      const unsub3 = onSnapshot(collection(db, "users"), (snap) => {
        usersList = [];
        snap.forEach(doc => usersList.push({ ...doc.data(), id: doc.id }));
        notify();
      }, (err) => {
        console.warn("Failed to subscribe to 'users' collection:", err);
        notify();
      });

      return () => {
        unsub1();
        unsub2();
        unsub3();
      };
    }
  },

  subscribeAnalytics(callback) {
    if (isMockMode) {
      const run = () => {
        const store = getMockStore();
        const users = store.users;
        const matches = store.matches;
        
        const pending = users.filter(u => {
          const s = getCleanStatus(u.status);
          const hasCompletedProfile = u.profileCompleted !== false;
          return (s === "pending" || s === "requested") && hasCompletedProfile;
        }).length;
        const verified = users.filter(u => u.verifiedBadge === true).length;
        const warned = users.filter(u => getCleanStatus(u.status) === "warned").length;
        const rejected = users.filter(u => getCleanStatus(u.status) === "rejected").length;
        const total = users.length;
        const successful = matches.filter(m => m.status === "accepted").length;

        callback({
          totalRegistered: total,
          pendingRequests: pending,
          verifiedProfiles: verified,
          warnedProfiles: warned,
          successfulMatches: successful,
          rejectedProfiles: rejected
        });
      };
      run();
      const listener = () => run();
      mockListeners.push(listener);
      return () => {
        mockListeners = mockListeners.filter(l => l !== listener);
      };
    } else {
      let profilesList = [];
      let profileList = [];
      let usersList = [];
      let matches = [];

      const computeAndCallback = () => {
        const unified = mergeLists(profilesList, profileList, usersList);
        const pending = unified.filter(u => {
          const s = getCleanStatus(u.status);
          const hasCompletedProfile = u.profileCompleted === true;
          return (s === "pending" || s === "requested") && hasCompletedProfile;
        }).length;
        const verified = unified.filter(u => u.verifiedBadge === true).length;
        const warned = unified.filter(u => getCleanStatus(u.status) === "warned").length;
        const rejected = unified.filter(u => getCleanStatus(u.status) === "rejected").length;
        const total = unified.length;
        const successful = matches.filter(m => m.status === "accepted").length;

        callback({
          totalRegistered: total,
          pendingRequests: pending,
          verifiedProfiles: verified,
          warnedProfiles: warned,
          successfulMatches: successful,
          rejectedProfiles: rejected
        });
      };

      const unsub1 = onSnapshot(collection(db, "profiles"), (snap) => {
        profilesList = [];
        snap.forEach(doc => profilesList.push({ ...doc.data(), id: doc.id }));
        computeAndCallback();
      });

      const unsub2 = onSnapshot(collection(db, "profile"), (snap) => {
        profileList = [];
        snap.forEach(doc => profileList.push({ ...doc.data(), id: doc.id }));
        computeAndCallback();
      });

      const unsubUsers = onSnapshot(collection(db, "users"), (snap) => {
        usersList = [];
        snap.forEach(doc => usersList.push({ ...doc.data(), id: doc.id }));
        computeAndCallback();
      });

      const unsubMatches = onSnapshot(collection(db, "matches"), (snap) => {
        matches = [];
        snap.forEach(d => matches.push(d.data()));
        computeAndCallback();
      });

      return () => {
        unsub1();
        unsub2();
        unsubUsers();
        unsubMatches();
      };
    }
  },

  subscribeNotifications(callback) {
    if (isMockMode) {
      const run = () => {
        const store = getMockStore();
        callback(store.notifications);
      };
      run();
      const listener = () => run();
      mockListeners.push(listener);
      return () => {
        mockListeners = mockListeners.filter(l => l !== listener);
      };
    } else {
      const q = query(collection(db, "notifications"), orderBy("time", "desc"));
      return onSnapshot(q, (snapshot) => {
        const list = [];
        snapshot.forEach((doc) => {
          list.push({ ...doc.data(), id: doc.id });
        });
        callback(list);
      });
    }
  },

  subscribeMatches(callback) {
    if (isMockMode) {
      const run = () => {
        const store = getMockStore();
        callback(store.matches);
      };
      run();
      const listener = () => run();
      mockListeners.push(listener);
      return () => {
        mockListeners = mockListeners.filter(l => l !== listener);
      };
    } else {
      const q = collection(db, "matches");
      return onSnapshot(q, (snapshot) => {
        const list = [];
        snapshot.forEach((doc) => {
          list.push({ ...doc.data(), id: doc.id });
        });
        callback(list);
      }, (error) => {
        console.error("Matches subscription error:", error);
      });
    }
  },

  subscribePendingReports(callback) {
    if (isMockMode) {
      const run = () => {
        const store = getMockStore();
        const pending = (store.reports || []).filter(r => r.status === "pending");
        callback(pending);
      };
      run();
      const listener = () => run();
      mockListeners.push(listener);
      return () => {
        mockListeners = mockListeners.filter(l => l !== listener);
      };
    } else {
      let reportsList = [];
      let usersList = [];

      const notify = () => {
        const mapped = reportsList.map(r => {
          const reporter = usersList.find(u => u.uid === r.reporterId || u.id === r.reporterId);
          const reported = usersList.find(u => u.uid === r.reportedId || u.id === r.reportedId);
          return {
            ...r,
            reporterDetails: reporter || { fullName: r.reporterId || "Unknown User" },
            reportedDetails: reported || { fullName: r.reportedId || "Unknown User" }
          };
        });
        callback(mapped);
      };

      const unsubUsers = this.subscribeAllUsers((users) => {
        usersList = users;
        notify();
      });

      const q = query(collection(db, "reports"), where("status", "==", "pending"));
      const unsubReports = onSnapshot(q, (snapshot) => {
        reportsList = [];
        snapshot.forEach((doc) => {
          reportsList.push({ ...doc.data(), id: doc.id });
        });
        notify();
      }, (error) => {
        console.error("Pending reports subscription error:", error);
      });

      return () => {
        unsubUsers();
        unsubReports();
      };
    }
  },

  subscribeAllReports(callback) {
    if (isMockMode) {
      const run = () => {
        const store = getMockStore();
        const reportsList = (store.reports || []).map(r => {
          const reporter = store.users.find(u => u.uid === r.reporterId);
          const reported = store.users.find(u => u.uid === r.reportedId);
          return {
            ...r,
            reporterDetails: reporter || { fullName: "Unknown User" },
            reportedDetails: reported || { fullName: "Unknown User" }
          };
        });
        callback(reportsList);
      };
      run();
      const listener = () => run();
      mockListeners.push(listener);
      return () => {
        mockListeners = mockListeners.filter(l => l !== listener);
      };
    } else {
      let reportsList = [];
      let usersList = [];

      const notify = () => {
        const mapped = reportsList.map(r => {
          const reporter = usersList.find(u => u.uid === r.reporterId || u.id === r.reporterId);
          const reported = usersList.find(u => u.uid === r.reportedId || u.id === r.reportedId);
          return {
            ...r,
            reporterDetails: reporter || { fullName: r.reporterId || "Unknown User" },
            reportedDetails: reported || { fullName: r.reportedId || "Unknown User" }
          };
        });
        callback(mapped);
      };

      const unsubUsers = this.subscribeAllUsers((users) => {
        usersList = users;
        notify();
      });

      const q = query(collection(db, "reports"), orderBy("createdAt", "desc"));
      const unsubReports = onSnapshot(q, (snapshot) => {
        reportsList = [];
        snapshot.forEach((doc) => {
          reportsList.push({ ...doc.data(), id: doc.id });
        });
        notify();
      }, (error) => {
        console.error("All reports subscription error:", error);
      });

      return () => {
        unsubUsers();
        unsubReports();
      };
    }
  },

  // --- READS ---
  
  async getUsers() {
    if (isMockMode) {
      const store = getMockStore();
      return store.users;
    } else {
      const results = await Promise.allSettled([
        getDocs(collection(db, "profiles")),
        getDocs(collection(db, "profile")),
        getDocs(collection(db, "users"))
      ]);

      const profilesList = [];
      if (results[0].status === "fulfilled") {
        results[0].value.forEach((doc) => profilesList.push({ ...doc.data(), id: doc.id }));
      }

      const profileList = [];
      if (results[1].status === "fulfilled") {
        results[1].value.forEach((doc) => profileList.push({ ...doc.data(), id: doc.id }));
      }

      const usersList = [];
      if (results[2].status === "fulfilled") {
        results[2].value.forEach((doc) => usersList.push({ ...doc.data(), id: doc.id }));
      }

      const list = mergeLists(profilesList, profileList, usersList);

      // Sort in-memory by createdAt descending
      list.sort((a, b) => {
        const timeA = a.createdAt ? (a.createdAt.seconds ? new Date(a.createdAt.seconds * 1000) : new Date(a.createdAt)) : new Date(0);
        const timeB = b.createdAt ? (b.createdAt.seconds ? new Date(b.createdAt.seconds * 1000) : new Date(b.createdAt)) : new Date(0);
        return timeB - timeA;
      });
      return list;
    }
  },

  async getMatches() {
    if (isMockMode) {
      const store = getMockStore();
      return store.matches;
    } else {
      const q = collection(db, "matches");
      const querySnapshot = await getDocs(q);
      const list = [];
      querySnapshot.forEach((doc) => {
        list.push({ ...doc.data(), id: doc.id });
      });
      return list;
    }
  },

  // --- WRITES ---

  async approveUser(uid) {
    if (isMockMode) {
      const store = getMockStore();
      const userIndex = store.users.findIndex(u => u.uid === uid);
      if (userIndex !== -1) {
        const u = store.users[userIndex];
        u.status = "approved";
        
        if (!store.verifications) store.verifications = {};
        store.verifications[uid] = {
          ...(store.verifications[uid] || {}),
          governmentIdImage: store.verifications[uid]?.governmentIdImage || "",
          governmentIdType: store.verifications[uid]?.governmentIdType || "Aadhaar",
          verificationStatus: store.verifications[uid]?.verificationStatus || "Needs Review",
          verificationScore: store.verifications[uid]?.verificationScore || 0,
          extractedData: store.verifications[uid]?.extractedData || null,
          profileName: u.fullName || "",
          profileDob: u.dob || "",
          profileGender: u.gender || "",
          profileLocation: u.location || "",
          approvedAt: new Date().toISOString()
        };
        
        // Log notification
        store.notifications.unshift({
          id: "notif_" + Date.now(),
          text: `Approved profile for ${u.fullName}`,
          time: new Date().toISOString()
        });
        
        saveMockStore(store);
      }
      return true;

    } else {
      const profileDocRef = await getProfileDocRef(uid);
      await setDoc(profileDocRef, { status: "approved" }, { merge: true });
      
      // Read profile data to store in verification
      const profileSnap = await getDoc(profileDocRef);
      const profileData = profileSnap.exists() ? profileSnap.data() : {};
      
      // Update users/uid document too if it exists
      const uDocRef = doc(db, "users", uid);
      const uDoc = await getDoc(uDocRef);
      if (uDoc.exists()) {
        await updateDoc(uDocRef, { status: "approved" });
      }
      
      // Read existing verification doc to preserve user-submitted Aadhaar link
      const verDocRef = doc(db, "verifications", uid);
      const existingVerSnap = await getDoc(verDocRef);
      const existingVer = existingVerSnap.exists() ? existingVerSnap.data() : {};
      
      // Always write/merge a verification record with profile fields so OCR can cross-reference.
      // Preserve the user's Aadhaar link if they already submitted one.
      await setDoc(verDocRef, {
        governmentIdImage: existingVer.governmentIdImage || profileData.governmentIdImage || "",
        governmentIdType: existingVer.governmentIdType || "Aadhaar",
        verificationStatus: existingVer.verificationStatus || "Needs Review",
        verificationScore: existingVer.verificationScore || 0,
        extractedData: existingVer.extractedData || null,
        profileName: profileData.fullName || "",
        profileDob: profileData.dob || "",
        profileGender: profileData.gender || "",
        profileLocation: profileData.location || "",
        approvedAt: new Date().toISOString()
      }, { merge: true });

      try {
        await addDoc(collection(db, "notifications"), {
          text: `Approved profile for ID ${uid}`,
          time: new Date().toISOString()
        });
      } catch (err) {
        console.warn("Failed to log notification for approval:", err);
      }
      return true;
    }
  },


  async rejectUser(uid, reason) {
    if (isMockMode) {
      const store = getMockStore();
      const userIndex = store.users.findIndex(u => u.uid === uid);
      if (userIndex !== -1) {
        store.users[userIndex].status = "rejected";
        store.users[userIndex].rejectionReason = reason;
        store.users[userIndex].rejectedAt = new Date().toISOString();
        
        store.notifications.unshift({
          id: "notif_" + Date.now(),
          text: `Rejected profile for ${store.users[userIndex].fullName}. Reason: ${reason}`,
          time: new Date().toISOString()
        });
        
        saveMockStore(store);
      }
      return true;
    } else {
      const userDocRef = await getProfileDocRef(uid);
      await setDoc(userDocRef, {
        status: "rejected",
        rejectionReason: reason,
        rejectedAt: serverTimestamp()
      }, { merge: true });
      
      // Update users/uid document too if it exists
      const uDocRef = doc(db, "users", uid);
      const uDoc = await getDoc(uDocRef);
      if (uDoc.exists()) {
        await updateDoc(uDocRef, {
          status: "rejected",
          rejectionReason: reason,
          rejectedAt: serverTimestamp()
        });
      }
      
      try {
        await addDoc(collection(db, "notifications"), {
          text: `Rejected profile for ID ${uid}. Reason: ${reason}`,
          time: new Date().toISOString()
        });
      } catch (err) {
        console.warn("Failed to log notification for rejection:", err);
      }
      return true;
    }
  },

  async flagUser(uid, reason) {
    if (isMockMode) {
      const store = getMockStore();
      const userIndex = store.users.findIndex(u => u.uid === uid);
      if (userIndex !== -1) {
        store.users[userIndex].status = "flagged";
        store.users[userIndex].flagReason = reason;
        
        store.notifications.unshift({
          id: "notif_" + Date.now(),
          text: `Flagged profile for ${store.users[userIndex].fullName}. Reason: ${reason}`,
          time: new Date().toISOString()
        });
        
        saveMockStore(store);
      }
      return true;
    } else {
      const userDocRef = await getProfileDocRef(uid);
      await setDoc(userDocRef, {
        status: "flagged",
        flagReason: reason
      }, { merge: true });
      
      // Update users/uid document too if it exists
      const uDocRef = doc(db, "users", uid);
      const uDoc = await getDoc(uDocRef);
      if (uDoc.exists()) {
        await updateDoc(uDocRef, {
          status: "flagged",
          flagReason: reason
        });
      }
      
      try {
        await addDoc(collection(db, "notifications"), {
          text: `Flagged profile for ID ${uid}. Reason: ${reason}`,
          time: new Date().toISOString()
        });
      } catch (err) {
        console.warn("Failed to log notification for flagging:", err);
      }
      return true;
    }
  },

  async approveVerificationBadge(uid) {
    if (isMockMode) {
      const store = getMockStore();
      const userIndex = store.users.findIndex(u => u.uid === uid);
      if (userIndex !== -1) {
        store.users[userIndex].verifiedBadge = true;
        store.users[userIndex].status = "approved";
        
        if (!store.verifications) store.verifications = {};
        if (!store.verifications[uid]) {
          store.verifications[uid] = {
            governmentIdImage: "",
            governmentIdType: "Aadhaar",
            verificationStatus: "Verified Likely",
            verificationScore: 100,
            extractedData: null
          };
        } else {
          store.verifications[uid].verificationStatus = "Verified Likely";
          store.verifications[uid].verificationScore = 100;
        }
        
        store.notifications.unshift({
          id: "notif_" + Date.now(),
          text: `Verified government ID and approved profile for ${store.users[userIndex].fullName}`,
          time: new Date().toISOString()
        });
        
        saveMockStore(store);
      }
      return true;
    } else {
      const userDocRef = await getProfileDocRef(uid);
      await setDoc(userDocRef, { verifiedBadge: true, status: "approved" }, { merge: true });
      
      // Update users/uid document too if it exists
      const uDocRef = doc(db, "users", uid);
      const uDoc = await getDoc(uDocRef);
      if (uDoc.exists()) {
        await updateDoc(uDocRef, { verifiedBadge: true, status: "approved" });
      }
      
      const verDocRef = doc(db, "verifications", uid);
      await setDoc(verDocRef, {
        verificationStatus: "Verified Likely",
        verificationScore: 100
      }, { merge: true });
      
      try {
        await addDoc(collection(db, "notifications"), {
          text: `Verified government ID and approved profile for ID ${uid}`,
          time: new Date().toISOString()
        });
      } catch (err) {
        console.warn("Failed to log notification for verification:", err);
      }
      return true;
    }
  },

  async uploadGovernmentId(uid, file, type = "Aadhaar") {
    if (isMockMode) {
      const store = getMockStore();
      const userIndex = store.users.findIndex(u => u.uid === uid);
      if (userIndex !== -1) {
        const reader = new FileReader();
        return new Promise((resolve) => {
          reader.onloadend = async () => {
            if (!store.verifications) store.verifications = {};
            if (!store.verifications[uid]) store.verifications[uid] = {};
            store.verifications[uid].governmentIdImage = reader.result;
            store.verifications[uid].governmentIdType = type;
            store.verifications[uid].verificationStatus = "Needs Review";

            const profileIndex = store.profiles ? store.profiles.findIndex(p => p.uid === uid || p.id === uid) : -1;
            if (profileIndex !== -1) {
              store.profiles[profileIndex].governmentIdImage = reader.result;
              store.profiles[profileIndex].governmentIdType = type;
            }

            if (userIndex !== -1) {
              store.users[userIndex].governmentIdImage = reader.result;
              store.users[userIndex].governmentIdType = type;
            }

            saveMockStore(store);
            resolve(reader.result);
          };
          reader.readAsDataURL(file);
        });
      }
      return null;
    } else {
      try {
        const storageRef = ref(storage, `governmentIds/${uid}_${Date.now()}_${file.name}`);
        
        // Race upload bytes against a 6-second timeout
        const uploadPromise = uploadBytes(storageRef, file);
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error("Firebase Storage connection timed out.")), 6000)
        );

        await Promise.race([uploadPromise, timeoutPromise]);
        const downloadURL = await getDownloadURL(storageRef);
        
        await this.saveGovernmentIdLink(uid, downloadURL, type);
        return downloadURL;
      } catch (err) {
        console.warn("Firebase Storage upload failed/timed out. Falling back to base64 storage:", err);
        try {
          const base64Link = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
          });
          
          let finalLink = base64Link;
          if (file.type.startsWith('image/')) {
            try {
              finalLink = await new Promise((resolve) => {
                const img = new window.Image();
                img.onload = () => {
                  const canvas = document.createElement('canvas');
                  const maxW = 800, maxH = 800;
                  let w = img.width, h = img.height;
                  if (w > h) {
                    if (w > maxW) { h = Math.round((h * maxW) / w); w = maxW; }
                  } else {
                    if (h > maxH) { w = Math.round((w * maxH) / h); h = maxH; }
                  }
                  canvas.width = w;
                  canvas.height = h;
                  const ctx = canvas.getContext('2d');
                  if (ctx) {
                    ctx.drawImage(img, 0, 0, w, h);
                    resolve(canvas.toDataURL('image/jpeg', 0.7));
                  } else {
                    resolve(base64Link);
                  }
                };
                img.onerror = () => resolve(base64Link);
                img.src = base64Link;
              });
            } catch (e) {
              console.warn("Failed to compress image in fallback:", e);
            }
          }
          await this.saveGovernmentIdLink(uid, finalLink, type);
          return finalLink;
        } catch (readErr) {
          console.error("Failed to read local file:", readErr);
          const localURL = URL.createObjectURL(file);
          return localURL;
        }
      }
    }
  },

  async saveGovernmentIdLink(uid, link, type = "Aadhaar") {
    if (isMockMode) {
      const store = getMockStore();
      const profileIndex = store.profiles ? store.profiles.findIndex(p => p.uid === uid || p.id === uid) : -1;
      if (profileIndex !== -1) {
        store.profiles[profileIndex].governmentIdImage = link;
        store.profiles[profileIndex].governmentIdType = type;
      }
      const userIndex = store.users.findIndex(u => u.uid === uid);
      if (userIndex !== -1) {
        store.users[userIndex].governmentIdImage = link;
        store.users[userIndex].governmentIdType = type;
      }
      if (!store.verifications) store.verifications = {};
      if (!store.verifications[uid]) store.verifications[uid] = {};
      store.verifications[uid].governmentIdImage = link;
      store.verifications[uid].governmentIdType = type;
      store.verifications[uid].verificationStatus = "Needs Review";
      saveMockStore(store);
      return link;
    } else {
      const profileDocRef = await getProfileDocRef(uid);
      await setDoc(profileDocRef, {
        governmentIdImage: link,
        governmentIdType: type
      }, { merge: true });
      const verDocRef = doc(db, "verifications", uid);
      await setDoc(verDocRef, {
        governmentIdImage: link,
        governmentIdType: type,
        verificationStatus: "Needs Review"
      }, { merge: true });
      const userDocRef = doc(db, "users", uid);
      await setDoc(userDocRef, {
        governmentIdImage: link,
        governmentIdType: type,
        status: 'pending',
        updatedAt: new Date().toISOString()
      }, { merge: true });
      return link;
    }
  },

  async updateOcrDetails(uid, ocrData) {
    if (isMockMode) {
      const store = getMockStore();
      const userIndex = store.users.findIndex(u => u.uid === uid);
      if (userIndex !== -1) {
        if (!store.verifications) store.verifications = {};
        if (!store.verifications[uid]) store.verifications[uid] = {};
        
        if (ocrData.extractedData !== undefined) {
          store.verifications[uid].extractedData = ocrData.extractedData;
        }
        if (ocrData.verificationScore !== undefined) {
          store.verifications[uid].verificationScore = ocrData.verificationScore;
        }
        if (ocrData.verificationStatus !== undefined) {
          store.verifications[uid].verificationStatus = ocrData.verificationStatus;
        }
        if (ocrData.governmentIdImage !== undefined) {
          store.verifications[uid].governmentIdImage = ocrData.governmentIdImage;
          const profileIndex = store.profiles ? store.profiles.findIndex(p => p.uid === uid || p.id === uid) : -1;
          if (profileIndex !== -1) {
            store.profiles[profileIndex].governmentIdImage = ocrData.governmentIdImage;
          }
          const userIndex = store.users.findIndex(u => u.uid === uid);
          if (userIndex !== -1) {
            store.users[userIndex].governmentIdImage = ocrData.governmentIdImage;
          }
        }
        if (ocrData.governmentIdType !== undefined) {
          store.verifications[uid].governmentIdType = ocrData.governmentIdType;
          const profileIndex = store.profiles ? store.profiles.findIndex(p => p.uid === uid || p.id === uid) : -1;
          if (profileIndex !== -1) {
            store.profiles[profileIndex].governmentIdType = ocrData.governmentIdType;
          }
          const userIndex = store.users.findIndex(u => u.uid === uid);
          if (userIndex !== -1) {
            store.users[userIndex].governmentIdType = ocrData.governmentIdType;
          }
        }
        saveMockStore(store);
      }
      return true;
    } else {
      const verDocRef = doc(db, "verifications", uid);
      const payload = {};
      
      if (ocrData.extractedData !== undefined) {
        payload.extractedData = ocrData.extractedData;
      }
      if (ocrData.verificationScore !== undefined) {
        payload.verificationScore = ocrData.verificationScore;
      }
      if (ocrData.verificationStatus !== undefined) {
        payload.verificationStatus = ocrData.verificationStatus;
      }
      if (ocrData.governmentIdImage !== undefined) {
        payload.governmentIdImage = ocrData.governmentIdImage;
      }
      if (ocrData.governmentIdType !== undefined) {
        payload.governmentIdType = ocrData.governmentIdType;
      }
      
      await setDoc(verDocRef, payload, { merge: true });

      if (ocrData.governmentIdImage !== undefined || ocrData.governmentIdType !== undefined) {
        const profilePayload = {};
        if (ocrData.governmentIdImage !== undefined) {
          profilePayload.governmentIdImage = ocrData.governmentIdImage;
        }
        if (ocrData.governmentIdType !== undefined) {
          profilePayload.governmentIdType = ocrData.governmentIdType;
        }
        const profileDocRef = await getProfileDocRef(uid);
        await setDoc(profileDocRef, profilePayload, { merge: true });
      }

      return true;
    }
  },

  async recordMatchAction(user1Id, user2Id, status) {
    if (isMockMode) {
      const store = getMockStore();
      const matchIndex = store.matches.findIndex(
        m => (m.user1Id === user1Id && m.user2Id === user2Id) || (m.user1Id === user2Id && m.user2Id === user1Id)
      );
      
      const u1 = store.users.find(u => u.uid === user1Id);
      const u2 = store.users.find(u => u.uid === user2Id);
      const score = calculateCompatibility(u1, u2);

      if (matchIndex !== -1) {
        store.matches[matchIndex].status = status;
        store.matches[matchIndex].updatedAt = new Date().toISOString();
        if (!store.matches[matchIndex].creator) {
          store.matches[matchIndex].creator = "admin";
        }
      } else {
        store.matches.push({
          id: "match_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
          user1Id,
          user2Id,
          user1Name: u1?.fullName || "User 1",
          user1Photo: u1?.profilePhoto || "",
          user1Denomination: u1?.denomination || "SDA Member",
          user2Name: u2?.fullName || "User 2",
          user2Photo: u2?.profilePhoto || "",
          user2Denomination: u2?.denomination || "SDA Member",
          compatibilityScore: score,
          status,
          gmeetStatus: "idle",
          adminAssistance: {},
          adminAssistanceStatus: "none",
          reviews: {},
          creator: "admin",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
      }

      if (status === "accepted") {
        if (!Array.isArray(store.interests)) {
          store.interests = [];
        }
        const interestIndex = store.interests.findIndex(
          i => (i.senderId === user1Id && i.receiverId === user2Id) || (i.senderId === user2Id && i.receiverId === user1Id)
        );
        if (interestIndex !== -1) {
          store.interests[interestIndex].status = "accepted";
          store.interests[interestIndex].updatedAt = new Date().toISOString();
        } else {
          store.interests.push({
            id: "interest_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
            senderId: user1Id,
            receiverId: user2Id,
            status: "accepted",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });
        }
      }

      store.notifications.unshift({
        id: "notif_" + Date.now(),
        text: `Admin ${status === 'accepted' ? 'approved' : 'rejected'} match suggestion between ${u1?.fullName} and ${u2?.fullName} (${score}% compatible)`,
        time: new Date().toISOString()
      });

      saveMockStore(store);
      return true;
    } else {
      let score = 0;
      let user1Name = "User 1";
      let user1Photo = "";
      let user1Denomination = "SDA Member";
      let user2Name = "User 2";
      let user2Photo = "";
      let user2Denomination = "SDA Member";

      try {
        const u1Doc = await getDoc(doc(db, "profiles", user1Id));
        const u2Doc = await getDoc(doc(db, "profiles", user2Id));
        if (u1Doc.exists()) {
          const d1 = u1Doc.data();
          user1Name = d1.fullName || "User 1";
          user1Photo = d1.image || d1.profilePhoto || "";
          user1Denomination = d1.denomination || "SDA Member";
        }
        if (u2Doc.exists()) {
          const d2 = u2Doc.data();
          user2Name = d2.fullName || "User 2";
          user2Photo = d2.image || d2.profilePhoto || "";
          user2Denomination = d2.denomination || "SDA Member";
        }
        if (u1Doc.exists() && u2Doc.exists()) {
          score = calculateCompatibility(u1Doc.data(), u2Doc.data());
        }
      } catch (err) {
        console.warn("Failed to retrieve profile details for compatibility score:", err);
      }

      const matchesCol = collection(db, "matches");
      const q = query(
        matchesCol,
        where("user1Id", "in", [user1Id, user2Id])
      );
      const snap = await getDocs(q);
      const existingMatchDoc = snap.docs.find(d => {
        const data = d.data();
        return (data.user1Id === user1Id && data.user2Id === user2Id) || (data.user1Id === user2Id && data.user2Id === user1Id);
      });

      if (existingMatchDoc) {
        await updateDoc(existingMatchDoc.ref, {
          status,
          compatibilityScore: score,
          updatedAt: serverTimestamp()
        });
      } else {
        await addDoc(matchesCol, {
          user1Id,
          user2Id,
          user1Name,
          user1Photo,
          user1Denomination,
          user2Name,
          user2Photo,
          user2Denomination,
          status,
          gmeetStatus: "idle",
          adminAssistance: {},
          adminAssistanceStatus: "none",
          reviews: {},
          compatibilityScore: score,
          creator: "admin",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }

      if (status === "accepted") {
        try {
          const docRef1 = doc(db, "interests", `${user1Id}_${user2Id}`);
          const docRef2 = doc(db, "interests", `${user2Id}_${user1Id}`);
          const snap1 = await getDoc(docRef1);
          const snap2 = await getDoc(docRef2);
          
          if (snap1.exists()) {
            await updateDoc(docRef1, { status: "accepted", updatedAt: serverTimestamp() });
          } else if (snap2.exists()) {
            await updateDoc(docRef2, { status: "accepted", updatedAt: serverTimestamp() });
          } else {
            await setDoc(docRef1, {
              senderId: user1Id,
              receiverId: user2Id,
              status: "accepted",
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp()
            });
          }
        } catch (err) {
          console.warn("Failed to create/update interests on admin match approval:", err);
        }
      }
      return true;
    }
  },

  async acceptMatch(user1Id, user2Id) {
    return this.recordMatchAction(user1Id, user2Id, "accepted");
  },

  async rejectMatch(user1Id, user2Id) {
    return this.recordMatchAction(user1Id, user2Id, "rejected");
  },

  async updateMatchFeedback(user1Id, user2Id, feedback) {
    if (isMockMode) {
      const store = getMockStore();
      const matchIndex = store.matches.findIndex(
        m => (m.user1Id === user1Id && m.user2Id === user2Id) || (m.user1Id === user2Id && m.user2Id === user1Id)
      );
      if (matchIndex !== -1) {
        const match = store.matches[matchIndex];
        match.feedback = feedback;
        if (feedback.action === "block") {
          match.status = "blocked";
        }
        match.updatedAt = new Date().toISOString();
        
        const u1 = store.users.find(u => u.uid === user1Id);
        const u2 = store.users.find(u => u.uid === user2Id);
        store.notifications.unshift({
          id: "notif_" + Date.now(),
          text: `User feedback recorded between ${u1?.fullName} and ${u2?.fullName}: Action is '${feedback.action}'`,
          time: new Date().toISOString()
        });
        
        saveMockStore(store);
      }
      return true;
    } else {
      const q = query(
        collection(db, "matches"),
        where("user1Id", "in", [user1Id, user2Id])
      );
      const snap = await getDocs(q);
      const matchDoc = snap.docs.find(d => {
        const data = d.data();
        return (data.user1Id === user1Id && data.user2Id === user2Id) || (data.user1Id === user2Id && data.user2Id === user1Id);
      });
      if (matchDoc) {
        const docRef = matchDoc.ref;
        const updateData = {
          feedback,
          updatedAt: serverTimestamp()
        };
        if (feedback.action === "block") {
          updateData.status = "blocked";
        }
        await updateDoc(docRef, updateData);
      }
      return true;
    }
  },

  async joinAdminAssistance(user1Id, user2Id) {
    if (isMockMode) {
      const store = getMockStore();
      const matchIndex = store.matches.findIndex(
        m => (m.user1Id === user1Id && m.user2Id === user2Id) || (m.user1Id === user2Id && m.user2Id === user1Id)
      );
      if (matchIndex !== -1) {
        store.matches[matchIndex].adminAssistanceStatus = "joined";
        store.matches[matchIndex].updatedAt = new Date().toISOString();
        saveMockStore(store);
      }
      return true;
    } else {
      const q = query(
        collection(db, "matches"),
        where("user1Id", "in", [user1Id, user2Id])
      );
      const snap = await getDocs(q);
      const matchDoc = snap.docs.find(d => {
        const data = d.data();
        return (data.user1Id === user1Id && data.user2Id === user2Id) || (data.user1Id === user2Id && data.user2Id === user1Id);
      });
      if (matchDoc) {
        await updateDoc(matchDoc.ref, {
          adminAssistanceStatus: "joined",
          updatedAt: serverTimestamp()
        });
      }
      return true;
    }
  },

  async requestAdminAssistance(matchId, requesterId) {
    if (isMockMode) {
      const store = getMockStore();
      const matchIndex = store.matches.findIndex(
        m => m.id === matchId || m.matchId === matchId
      );
      if (matchIndex === -1) return false;

      const match = store.matches[matchIndex];
      const requestedBy = Array.isArray(match.adminRequestedBy)
        ? Array.from(new Set([...match.adminRequestedBy, requesterId]))
        : [requesterId];

      const updatedStatus = requestedBy.length >= 2 ? "active" : "pending";
      store.matches[matchIndex].adminRequestedBy = requestedBy;
      store.matches[matchIndex].adminAssistanceStatus = updatedStatus;
      store.matches[matchIndex].adminRequestedAt = new Date().toISOString();
      store.matches[matchIndex].updatedAt = new Date().toISOString();

      const u1 = store.users.find((u) => u.uid === match.user1Id);
      const u2 = store.users.find((u) => u.uid === match.user2Id);
      const requesterName = store.users.find((u) => u.uid === requesterId)?.fullName || requesterId;
      const title = updatedStatus === "active"
        ? `Admin assistance activated for ${u1?.fullName || match.user1Id} and ${u2?.fullName || match.user2Id}`
        : `${requesterName} requested admin assistance for a live call`;

      store.notifications.unshift({
        id: "notif_" + Date.now(),
        text: title,
        time: new Date().toISOString(),
        metadata: {
          matchId,
          requesterId,
          user1Id: match.user1Id,
          user2Id: match.user2Id,
          status: updatedStatus
        }
      });

      saveMockStore(store);
      return store.matches[matchIndex];
    } else {
      const matchRef = doc(db, "matches", matchId);
      const matchSnap = await getDoc(matchRef);
      if (!matchSnap.exists()) return false;

      const match = matchSnap.data();
      const existingRequestedBy = Array.isArray(match.adminRequestedBy) ? match.adminRequestedBy : [];
      const requestedBy = Array.from(new Set([...existingRequestedBy, requesterId]));
      const updatedStatus = requestedBy.length >= 2 ? "active" : "pending";
      const updateData = {
        adminRequestedBy: requestedBy,
        adminRequestedAt: serverTimestamp(),
        adminAssistanceStatus: updatedStatus,
        updatedAt: serverTimestamp()
      };

      await updateDoc(matchRef, updateData);

      await addDoc(collection(db, "notifications"), {
        type: updatedStatus === "active" ? "admin_assistance_active" : "admin_assistance_pending",
        matchId,
        requesterId,
        user1Id: match.user1Id,
        user2Id: match.user2Id,
        text: updatedStatus === "active"
          ? `Admin assistance activated for ${match.user1Id} and ${match.user2Id}.`
          : `Admin assistance pending for ${match.user1Id} and ${match.user2Id}. Waiting for the second user to confirm.`,
        time: serverTimestamp()
      });

      return { ...match, ...updateData, id: matchId };
    }
  },

  async scheduleAdminAssistance(user1Id, user2Id, time) {
    if (isMockMode) {
      const store = getMockStore();
      const matchIndex = store.matches.findIndex(
        m => (m.user1Id === user1Id && m.user2Id === user2Id) || (m.user1Id === user2Id && m.user2Id === user1Id)
      );
      if (matchIndex !== -1) {
        store.matches[matchIndex].adminAssistanceStatus = "scheduled";
        store.matches[matchIndex].scheduledCallTime = time;
        store.matches[matchIndex].updatedAt = new Date().toISOString();
        const match = store.matches[matchIndex];
        store.notifications.unshift({
          id: "notif_" + Date.now(),
          text: `Meeting scheduled for ${match.user1Id} and ${match.user2Id} on ${time}.`,
          time: new Date().toISOString(),
          metadata: { matchId: match.id, user1Id: match.user1Id, user2Id: match.user2Id, scheduledCallTime: time }
        });
        saveMockStore(store);
      }
      return true;
    } else {
      const q = query(
        collection(db, "matches"),
        where("user1Id", "in", [user1Id, user2Id])
      );
      const snap = await getDocs(q);
      const matchDoc = snap.docs.find(d => {
        const data = d.data();
        return (data.user1Id === user1Id && data.user2Id === user2Id) || (data.user1Id === user2Id && data.user2Id === user1Id);
      });
      if (matchDoc) {
        await updateDoc(matchDoc.ref, {
          adminAssistanceStatus: "scheduled",
          scheduledCallTime: time,
          updatedAt: serverTimestamp()
        });
        await addDoc(collection(db, "notifications"), {
          type: "admin_assistance_scheduled",
          matchId: matchDoc.id,
          user1Id,
          user2Id,
          text: `Admin scheduled a meeting for ${user1Id} and ${user2Id} on ${time}.`,
          scheduledCallTime: time,
          time: serverTimestamp()
        });
      }
      return true;
    }
  },

  async leaveAdminAssistance(user1Id, user2Id) {
    if (isMockMode) {
      const store = getMockStore();
      const matchIndex = store.matches.findIndex(
        m => (m.user1Id === user1Id && m.user2Id === user2Id) || (m.user1Id === user2Id && m.user2Id === user1Id)
      );
      if (matchIndex !== -1) {
        store.matches[matchIndex].adminAssistanceStatus = "left";
        store.matches[matchIndex].updatedAt = new Date().toISOString();
        saveMockStore(store);
      }
      return true;
    } else {
      const q = query(
        collection(db, "matches"),
        where("user1Id", "in", [user1Id, user2Id])
      );
      const snap = await getDocs(q);
      const matchDoc = snap.docs.find(d => {
        const data = d.data();
        return (data.user1Id === user1Id && data.user2Id === user2Id) || (data.user1Id === user2Id && data.user2Id === user1Id);
      });
      if (matchDoc) {
        await updateDoc(matchDoc.ref, {
          adminAssistanceStatus: "left",
          updatedAt: serverTimestamp()
        });
      }
      return true;
    }
  },

  async updateVideoCallStatus(matchId, status, callerId = null, calleeId = null) {
    if (isMockMode) {
      const store = getMockStore();
      const matchIndex = store.matches.findIndex((m) => m.id === matchId || m.matchId === matchId);
      if (matchIndex !== -1) {
        store.matches[matchIndex].gmeetStatus = status;
        if (callerId) store.matches[matchIndex].callerId = callerId;
        if (calleeId) store.matches[matchIndex].calleeId = calleeId;
        store.matches[matchIndex].updatedAt = new Date().toISOString();
        saveMockStore(store);
      }
      return true;
    } else {
      const matchRef = doc(db, "matches", matchId);
      const updateData = {
        gmeetStatus: status,
        updatedAt: serverTimestamp()
      };
      if (callerId) updateData.callerId = callerId;
      if (calleeId) updateData.calleeId = calleeId;
      await updateDoc(matchRef, updateData);
      return true;
    }
  },

  async banUserAndResolve(reportId, uid, reason) {
    if (isMockMode) {
      const store = getMockStore();
      
      // Remove mock user completely to simulate profile deletion
      const userIndex = store.users.findIndex(u => u.uid === uid);
      let userName = uid;
      if (userIndex !== -1) {
        userName = store.users[userIndex].fullName;
        store.users.splice(userIndex, 1);
      }
      
      // Clean up mock verifications
      if (store.verifications && store.verifications[uid]) {
        delete store.verifications[uid];
      }

      // Clean up mock matches
      if (Array.isArray(store.matches)) {
        store.matches = store.matches.filter(m => m.user1Id !== uid && m.user2Id !== uid);
      }
      // Clean up mock interests
      if (Array.isArray(store.interests)) {
        store.interests = store.interests.filter(i => i.senderId !== uid && i.receiverId !== uid);
      }
      // Clean up mock curated matches
      if (Array.isArray(store.curatedMatches)) {
        store.curatedMatches = store.curatedMatches.filter(m => m.user1Id !== uid && m.user2Id !== uid);
      }

      // Resolve report
      const reportIndex = store.reports.findIndex(r => r.id === reportId);
      if (reportIndex !== -1) {
        store.reports[reportIndex].status = "resolved";
        store.reports[reportIndex].resolvedAt = new Date().toISOString();
        store.reports[reportIndex].actionTaken = "deleted";
      }

      // Add notification log
      store.notifications.unshift({
        id: "notif_" + Date.now(),
        text: `Deleted profile: ${userName}. Reason: ${reason}`,
        time: new Date().toISOString()
      });

      saveMockStore(store);
      return true;
    } else {
      uid = await resolveRealUid(uid);

      
      // Delete the user profile document if it exists, removing the user from the website database.
      try {
        const profileDocRef = await getProfileDocRef(uid);
        const profileSnap = await getDoc(profileDocRef);
        if (profileSnap.exists()) {
          await deleteDoc(profileDocRef);
        }

        // Remove any orphaned profiles with matching uid or id fields.
        const profileQueries = [
          query(collection(db, "profiles"), where("uid", "==", uid)),
          query(collection(db, "profiles"), where("id", "==", uid)),
          query(collection(db, "profiles"), where("userId", "==", uid))
        ];
        for (const profileQuery of profileQueries) {
          const profileSnapList = await getDocs(profileQuery);
          for (const docSnap of profileSnapList.docs) {
            await deleteDoc(docSnap.ref).catch(() => {});
          }
        }

        // Remove any docs from the singular profile collection.
        const singularProfileQueries = [
          query(collection(db, "profile"), where("uid", "==", uid)),
          query(collection(db, "profile"), where("id", "==", uid)),
          query(collection(db, "profile"), where("userId", "==", uid))
        ];
        for (const profileQuery of singularProfileQueries) {
          const profileSnapList = await getDocs(profileQuery);
          for (const docSnap of profileSnapList.docs) {
            await deleteDoc(docSnap.ref).catch(() => {});
          }
        }

        // Remove the user record from the users collection.
        const uDocRef = doc(db, "users", uid);
        await deleteDoc(uDocRef).catch(() => {});

        // Remove the user's verification document.
        const verificationRef = doc(db, "verifications", uid);
        await deleteDoc(verificationRef).catch(() => {});
      } catch (err) {
        console.warn("Failed to delete user profile document during delete action:", err);
      }

      // Clean up chat history and summary documents.
      try {
        const chatRef = doc(db, "chats", uid);
        const messagesQuery = query(collection(db, "chats", uid, "messages"));
        const messagesSnap = await getDocs(messagesQuery).catch(() => null);
        if (messagesSnap) {
          for (const docSnap of messagesSnap.docs) {
            await deleteDoc(docSnap.ref).catch(() => {});
          }
        }
        await deleteDoc(chatRef).catch(() => {});
      } catch (err) {
        console.warn("Failed to delete user chat docs during delete action:", err);
      }

      // Clean up matches in Firestore
      const matchesRef = collection(db, "matches");
      const matchesSnap = await getDocs(matchesRef);
      for (const docSnap of matchesSnap.docs) {
        const data = docSnap.data();
        if (data.user1Id === uid || data.user2Id === uid) {
          await deleteDoc(docSnap.ref).catch(() => {});
        }
      }

      // Clean up interests in Firestore
      const interestsRef = collection(db, "interests");
      const interestsSnap = await getDocs(interestsRef);
      for (const docSnap of interestsSnap.docs) {
        const data = docSnap.data();
        if (data.senderId === uid || data.receiverId === uid) {
          await deleteDoc(docSnap.ref).catch(() => {});
        }
      }

      // Clean up curatedMatches in Firestore (if collection exists)
      const curatedRef = collection(db, "curatedMatches");
      const curatedSnap = await getDocs(curatedRef).catch(() => null);
      if (curatedSnap) {
        for (const docSnap of curatedSnap.docs) {
          const data = docSnap.data();
          if (data.user1Id === uid || data.user2Id === uid) {
            await deleteDoc(docSnap.ref).catch(() => {});
          }
        }
      }

      // Clean up any moderation report docs that reference this user.
      try {
        const reportsQuery = query(collection(db, "reports"), where("reportedId", "==", uid));
        const reportsSnap = await getDocs(reportsQuery);
        for (const docSnap of reportsSnap.docs) {
          await deleteDoc(docSnap.ref).catch(() => {});
        }
      } catch (err) {
        console.warn("Failed to remove related report docs during delete action:", err);
      }

      // Clean up any block records referencing this user.
      try {
        const blockQueries = [
          query(collection(db, "blocks"), where("blockedBy", "==", uid)),
          query(collection(db, "blocks"), where("blockedUser", "==", uid))
        ];
        for (const blockQuery of blockQueries) {
          const blockSnap = await getDocs(blockQuery);
          for (const docSnap of blockSnap.docs) {
            await deleteDoc(docSnap.ref).catch(() => {});
          }
        }
      } catch (err) {
        console.warn("Failed to remove related block docs during delete action:", err);
      }

      // Add log
      try {
        await addDoc(collection(db, "notifications"), {
          text: `Deleted user profile ID ${uid}. Reason: ${reason}`,
          time: new Date().toISOString()
        });
      } catch (err) {
        console.warn("Failed to log notification for delete action:", err);
      }

      return true;
    }
  },

  async flagUserAndResolve(reportId, uid, reason) {
    if (isMockMode) {
      const store = getMockStore();
      
      // Update user status to warned
      const userIndex = store.users.findIndex(u => u.uid === uid);
      let userName = uid;
      if (userIndex !== -1) {
        store.users[userIndex].status = "warned";
        store.users[userIndex].warningReason = reason;
        userName = store.users[userIndex].fullName;
      }
      
      // Resolve report
      const reportIndex = store.reports.findIndex(r => r.id === reportId);
      if (reportIndex !== -1) {
        store.reports[reportIndex].status = "resolved";
        store.reports[reportIndex].resolvedAt = new Date().toISOString();
        store.reports[reportIndex].actionTaken = "warned";
      }

      // Add notification log
      store.notifications.unshift({
        id: "notif_" + Date.now(),
        text: `Warning issued to profile: ${userName}. Reason: ${reason}`,
        time: new Date().toISOString()
      });

      saveMockStore(store);
      return true;
    } else {
      uid = await resolveRealUid(uid);

      
      // Update user status in profiles Firestore (create if doesn't exist, to prevent crash)
      const userDocRef = await getProfileDocRef(uid);
      await setDoc(userDocRef, {
        status: "warned",
        warningReason: reason
      }, { merge: true });

      // Update profiles documents matching this uid or fullName in profiles collection
      try {
        const userProfileSnap = await getDoc(userDocRef);
        if (userProfileSnap.exists()) {
          const uName = userProfileSnap.data().fullName;
          if (uName) {
            const qProfiles = query(collection(db, "profiles"), where("fullName", "==", uName));
            const pSnaps = await getDocs(qProfiles);
            pSnaps.forEach(async (pDoc) => {
              await setDoc(pDoc.ref, {
                status: "warned",
                warningReason: reason
              }, { merge: true }).catch(() => {});
            });
          }
        }
      } catch (err) {
        console.warn("Failed to update matching profiles for warning:", err);
      }

      // Update users collection document too
      const uDocRef = doc(db, "users", uid);
      await setDoc(uDocRef, {
        status: "warned",
        warningReason: reason
      }, { merge: true });

      // Update report status in Firestore
      try {
        const reportDocRef = doc(db, "reports", reportId);
        await updateDoc(reportDocRef, {
          status: "resolved",
          resolvedAt: new Date().toISOString(),
          actionTaken: "warned"
        });
      } catch (err) {
        console.warn("Failed to update report status in Firestore:", err);
      }

      // Add log
      try {
        await addDoc(collection(db, "notifications"), {
          text: `Warning issued to profile ID ${uid}. Reason: ${reason}`,
          time: new Date().toISOString()
        });
      } catch (err) {
        console.warn("Failed to log notification for warning:", err);
      }

      return true;
    }
  },

  async dismissReport(reportId) {
    if (isMockMode) {
      const store = getMockStore();
      const reportIndex = store.reports.findIndex(r => r.id === reportId);
      if (reportIndex !== -1) {
        store.reports[reportIndex].status = "resolved";
        store.reports[reportIndex].resolvedAt = new Date().toISOString();
        store.reports[reportIndex].actionTaken = "dismissed";
        
        store.notifications.unshift({
          id: "notif_" + Date.now(),
          text: `Dismissed user report ID: ${reportId}`,
          time: new Date().toISOString()
        });
      }
      saveMockStore(store);
      return true;
    } else {

      try {
        const reportDocRef = doc(db, "reports", reportId);
        await updateDoc(reportDocRef, {
          status: "resolved",
          resolvedAt: new Date().toISOString(),
          actionTaken: "dismissed"
        });
      } catch (err) {
        console.warn("Failed to update report status in Firestore for dismissal:", err);
      }

      try {
        await addDoc(collection(db, "notifications"), {
          text: `Dismissed user report ID: ${reportId}`,
          time: new Date().toISOString()
        });
      } catch (err) {
        console.warn("Failed to log notification for report dismissal:", err);
      }

      return true;
    }
  },

  async seedLiveFirestore() {
    if (isMockMode) return false;
    try {
      // Seed Users
      for (const user of SEED_USERS) {
        const { uid, ...data } = user;
        const preferredInterests = SEED_PREFERED_INTERESTS[uid] || [];
        const ref = doc(db, "profiles", uid);
        await setDoc(ref, {
          ...data,
          preferences: {
            ...data.preferences,
            interests: preferredInterests
          },
          createdAt: new Date().toISOString()
        });
      }

      // Seed Verifications
      for (const [uid, verData] of Object.entries(SEED_VERIFICATIONS)) {
        const ref = doc(db, "verifications", uid);
        await setDoc(ref, verData);
      }

      return true;
    } catch (err) {
      console.error("Error seeding live Firestore:", err);
      throw err;
    }
  },

  // Subscribe to a SINGLE user's chat summary document (more reliable than listing /chats)
  subscribeUserChatSummary(userId, callback) {
    if (isMockMode) {
      const run = () => {
        const store = getMockStore();
        const summary = store.chatSummaries?.[userId] || null;
        callback(summary ? { id: userId, ...summary } : null);
      };
      run();
      const listener = () => run();
      mockListeners.push(listener);
      return () => { mockListeners = mockListeners.filter(l => l !== listener); };
    } else {
      const chatDocRef = doc(db, "chats", userId);
      return onSnapshot(chatDocRef, (snap) => {
        if (snap.exists()) {
          callback({ id: snap.id, ...snap.data() });
        } else {
          callback(null);
        }
      }, (error) => {
        console.warn(`Chat summary subscription error for ${userId}:`, error);
        callback(null);
      });
    }
  },

  subscribeMessages(chatId, callback) {
    if (isMockMode) {
      const run = () => {
        const store = getMockStore();
        const messages = (store.messages || []).filter(m => m.chatId === chatId);
        messages.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
        callback(messages);
      };
      run();
      const listener = () => run();
      mockListeners.push(listener);
      return () => {
        mockListeners = mockListeners.filter(l => l !== listener);
      };
    } else {
      const q = query(
        collection(db, "chats", chatId, "messages"),
        orderBy("timestamp", "asc")
      );
      return onSnapshot(q, (snapshot) => {
        const list = [];
        snapshot.forEach((doc) => {
          list.push({ ...doc.data(), id: doc.id });
        });
        callback(list);
      }, (error) => {
        console.error("Messages subscription error:", error);
      });
    }
  },

  async uploadChatImage(chatId, file) {
    if (isMockMode) {
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          resolve(reader.result);
        };
        reader.readAsDataURL(file);
      });
    } else {
      try {
        const storageRef = ref(storage, `chats/${chatId}/${Date.now()}_${file.name}`);
        
        // Race upload bytes against a 10-second timeout
        const uploadPromise = uploadBytes(storageRef, file);
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error("Firebase Storage connection timed out.")), 10000)
        );

        await Promise.race([uploadPromise, timeoutPromise]);
        const downloadURL = await getDownloadURL(storageRef);
        return downloadURL;
      } catch (err) {
        console.warn("Firebase Storage upload failed/timed out. Falling back to local Object URL preview:", err);
        return URL.createObjectURL(file);
      }
    }
  },

  async sendMessage(chatId, text, senderId = "admin", imageUrl = null) {
    if (isMockMode) {
      const store = getMockStore();
      if (!store.messages) store.messages = [];
      const newMsg = {
        id: "msg_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
        chatId,
        senderId,
        text,
        imageUrl,
        timestamp: new Date().toISOString()
      };
      store.messages.push(newMsg);

      if (!store.chatSummaries) store.chatSummaries = {};
      if (!store.chatSummaries[chatId]) store.chatSummaries[chatId] = {};
      store.chatSummaries[chatId].lastMessageText = imageUrl ? "📷 Image" : text;
      store.chatSummaries[chatId].lastMessageSenderId = senderId;
      store.chatSummaries[chatId].lastMessageTimestamp = new Date().toISOString();
      if (senderId === "admin") {
        store.chatSummaries[chatId].userReceivedCount = (store.chatSummaries[chatId].userReceivedCount || 0) + 1;
      } else {
        store.chatSummaries[chatId].adminReceivedCount = (store.chatSummaries[chatId].adminReceivedCount || 0) + 1;
      }

      saveMockStore(store);
      return newMsg;
    } else {
      // 1. Try to update the chat summary doc first so parent exists (prevents Firebase Rules get() error)
      try {
        const chatRef = doc(db, "chats", chatId);
        const updateData = {
          userId: chatId,
          participants: [chatId, 'admin'],
          lastMessageText: imageUrl ? "📷 Image" : (text || ""),
          lastMessageSenderId: senderId,
          lastMessageTimestamp: serverTimestamp(),
          userReceivedCount: increment(0),
          adminReceivedCount: increment(0)
        };
        if (senderId === "admin") {
          updateData.userReceivedCount = increment(1);
        } else {
          updateData.adminReceivedCount = increment(1);
        }
        await setDoc(chatRef, updateData, { merge: true });
      } catch (summaryErr) {
        console.warn("Chat summary update failed:", summaryErr.message);
      }

      // 2. Write the message to the subcollection SECOND
      const msgCollRef = collection(db, "chats", chatId, "messages");
      const messageData = {
        senderId,
        text: text || "",
        timestamp: serverTimestamp()
      };
      if (imageUrl) {
        messageData.imageUrl = imageUrl;
      }
      const docRef = await addDoc(msgCollRef, messageData);

      return { id: docRef.id, senderId, text, imageUrl, timestamp: new Date().toISOString() };
    }
  },

  async resetAdminReceivedCount(userId) {
    if (isMockMode) {
      const store = getMockStore();
      if (!store.chatSummaries) store.chatSummaries = {};
      if (!store.chatSummaries[userId]) store.chatSummaries[userId] = {};
      store.chatSummaries[userId].adminReceivedCount = 0;
      saveMockStore(store);
      return true;
    } else {
      const chatRef = doc(db, "chats", userId);
      await setDoc(chatRef, {
        adminReceivedCount: 0
      }, { merge: true });
      return true;
    }
  },

  async resetUserReceivedCount(userId) {
    if (isMockMode) {
      const store = getMockStore();
      if (!store.chatSummaries) store.chatSummaries = {};
      if (!store.chatSummaries[userId]) store.chatSummaries[userId] = {};
      store.chatSummaries[userId].userReceivedCount = 0;
      saveMockStore(store);
      return true;
    } else {
      const chatRef = doc(db, "chats", userId);
      await setDoc(chatRef, {
        userReceivedCount: 0
      }, { merge: true });
      return true;
    }
  },

  subscribeAllMessages(callback) {
    if (isMockMode) {
      const run = () => {
        const store = getMockStore();
        const summaries = [];
        const chatSummaries = store.chatSummaries || {};
        for (const [chatId, summary] of Object.entries(chatSummaries)) {
          summaries.push({
            id: chatId,
            ...summary
          });
        }
        callback(summaries);
      };
      run();
      const listener = () => run();
      mockListeners.push(listener);
      return () => {
        mockListeners = mockListeners.filter(l => l !== listener);
      };
    } else {
      const q = collection(db, "chats");
      return onSnapshot(q, (snapshot) => {
        const list = [];
        snapshot.forEach((doc) => {
          list.push({ ...doc.data(), id: doc.id });
        });
        callback(list);
      }, (error) => {
        console.error("All messages subscription error:", error);
      });
    }
  }
};