// Pure function test of mergeLists to verify ESM logic correctness
const parseArray = (val) => {
  if (Array.isArray(val)) return val;
  if (typeof val === "string") {
    if (!val.trim()) return [];
    return val.split(",").map(s => s.trim()).filter(Boolean);
  }
  return [];
};

// Merging logic copied directly from modified DatabaseService.js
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
      
      const profilePhoto = p.image || u.photoURL || p.profilePhoto || u.profilePhoto || "";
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
          interests: parseArray((p.preferences || {}).interests || (u.preferences || {}).interests),
          denominations: parseArray((p.preferences || {}).denominations || (u.preferences || {}).denominations),
          locations: parseArray((p.preferences || {}).locations || (u.preferences || {}).locations)
        }
      };
      unifiedList.push(merged);
    }
  }

  // Add unmatched profiles
  for (const p of profiles) {
    if (!matchedProfileIds.has(p.id)) {
      const profilePhoto = p.image || p.profilePhoto || "";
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
          interests: parseArray((p.preferences || {}).interests),
          denominations: parseArray((p.preferences || {}).denominations),
          locations: parseArray((p.preferences || {}).locations)
        }
      });
    }
  }

  // Add unmatched users
  for (const u of users) {
    if (!matchedUserIds.has(u.id)) {
      const profilePhoto = u.photoURL || u.profilePhoto || "";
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
          interests: parseArray((u.preferences || {}).interests),
          denominations: parseArray((u.preferences || {}).denominations),
          locations: parseArray((u.preferences || {}).locations)
        }
      });
    }
  }

  const uniqueList = [];
  const seenUids = new Set();
  for (const item of unifiedList) {
    if (!seenUids.has(item.uid)) {
      seenUids.add(item.uid);
      uniqueList.push(item);
    }
  }
  return uniqueList;
};

// Run tests
function runTest() {
  console.log("=== Running Unit Test for mergeLists ===");

  // Case 1: Unmatched User (newly registered user who hasn't completed setup)
  const usersList = [
    {
      id: "incomplete_user_1",
      fullName: "Incomplete Tester",
      photoURL: "https://example.com/tester.jpg",
      status: "incomplete",
      profileCompleted: false
    }
  ];
  const profilesList = [];
  const profileList = [];

  const list1 = mergeLists(profilesList, profileList, usersList);
  console.log("List 1 length:", list1.length);
  const user1 = list1[0];
  console.log("Incomplete user - status:", user1.status);
  console.log("Incomplete user - profileCompleted:", user1.profileCompleted);
  console.log("Incomplete user - profilePhoto:", user1.profilePhoto);
  console.log("Incomplete user - image:", user1.image);
  console.log("Incomplete user - photoURL:", user1.photoURL);

  if (user1.profileCompleted === false && user1.profilePhoto === "https://example.com/tester.jpg") {
    console.log("✅ Case 1 Passed!");
  } else {
    console.error("❌ Case 1 Failed!");
  }

  // Case 2: Matched User & Profile (fully completed setup)
  const usersList2 = [
    {
      id: "completed_user_2",
      fullName: "Completed Tester",
      photoURL: "https://example.com/tester_u.jpg",
      status: "pending",
      profileCompleted: true
    }
  ];
  const profilesList2 = [
    {
      id: "completed_user_2",
      fullName: "Completed Tester",
      image: "https://example.com/tester_p.jpg",
      status: "pending"
    }
  ];
  
  const list2 = mergeLists(profilesList2, [], usersList2);
  console.log("\nList 2 length:", list2.length);
  const user2 = list2[0];
  console.log("Completed user - status:", user2.status);
  console.log("Completed user - profileCompleted:", user2.profileCompleted);
  console.log("Completed user - profilePhoto:", user2.profilePhoto);
  console.log("Completed user - image:", user2.image);
  console.log("Completed user - photoURL:", user2.photoURL);

  if (user2.profileCompleted === true && user2.profilePhoto === "https://example.com/tester_p.jpg") {
    console.log("✅ Case 2 Passed!");
  } else {
    console.error("❌ Case 2 Failed!");
  }
}

runTest();
