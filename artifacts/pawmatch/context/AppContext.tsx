import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { getDogDistance, type LatLng } from "@/lib/geo";

export type LocationPermission = "granted" | "denied" | "undetermined";

export interface DogProfile {
  id: string;
  name: string;
  breed: string;
  age: number;
  bio: string;
  imageUri: string;
  distance: number;
  tags: string[];
  ownerName: string;
  photos?: string[];
}

export interface Match {
  id: string;
  dog: DogProfile;
  matchedAt: Date;
  lastMessage?: string;
  unread: number;
}

export interface Message {
  id: string;
  matchId: string;
  senderId: string;
  text: string;
  sentAt: Date;
}

export interface DogFilters {
  maxDistance: number;
  minAge: number;
  maxAge: number;
  breeds: string[];
}

export const DEFAULT_FILTERS: DogFilters = {
  maxDistance: 10,
  minAge: 0,
  maxAge: 15,
  breeds: [],
};

export function filterDogs(
  dogs: DogProfile[],
  f: DogFilters,
  userLocation: LatLng | null = null
): DogProfile[] {
  return dogs.filter(
    (d) =>
      getDogDistance(d, userLocation) <= f.maxDistance &&
      d.age >= f.minAge &&
      d.age <= f.maxAge &&
      (f.breeds.length === 0 || f.breeds.includes(d.breed))
  );
}

export interface MyDog {
  name: string;
  breed: string;
  age: number;
  bio: string;
  imageUri: string | null;
  ownerName: string;
  tags: string[];
  photos?: string[];
}

interface AppContextType {
  myDog: MyDog | null;
  setMyDog: (dog: MyDog) => void;
  matches: Match[];
  messages: Record<string, Message[]>;
  likedIds: Set<string>;
  dislikedIds: Set<string>;
  likeDog: (dog: DogProfile) => Promise<boolean>;
  dislikeDog: (dog: DogProfile) => void;
  unlikeDog: (dog: DogProfile) => Promise<void>;
  undislikeDog: (dog: DogProfile) => Promise<void>;
  sendMessage: (matchId: string, text: string) => void;
  isOnboarded: boolean;
  setIsOnboarded: (v: boolean) => void;
  filters: DogFilters;
  setFilters: (f: DogFilters) => void;
  userLocation: LatLng | null;
  locationPermission: LocationPermission;
  refreshLocation: () => Promise<void>;
}

const AppContext = createContext<AppContextType | null>(null);

const SAMPLE_DOGS: DogProfile[] = [
  {
    id: "1",
    name: "Bella",
    breed: "Golden Retriever",
    age: 3,
    bio: "I love fetch, long walks in the park, and stealing socks. Looking for a fellow adventurer to explore trails with!",
    imageUri: "https://images.unsplash.com/photo-1552053831-71594a27632d?w=400",
    distance: 1.2,
    tags: ["Playful", "Friendly", "Vaccinated"],
    ownerName: "Sarah",
    photos: [
      "https://images.unsplash.com/photo-1633722715534-1b22a8174a23?w=400",
      "https://images.unsplash.com/photo-1601979031925-424e53b6caaa?w=400",
      "https://images.unsplash.com/photo-1591946614720-90a587da4a36?w=400",
    ],
  },
  {
    id: "2",
    name: "Max",
    breed: "Border Collie",
    age: 2,
    bio: "Champion frisbee catcher. I have a PhD in Fetch from Doggo University. Very athletic and love meeting new friends.",
    imageUri: "https://images.unsplash.com/photo-1517849845537-4d257902454a?w=400",
    distance: 2.5,
    tags: ["Athletic", "Smart", "High-energy"],
    ownerName: "Jake",
    photos: [
      "https://images.unsplash.com/photo-1503256207526-0d5d80fa2f47?w=400",
      "https://images.unsplash.com/photo-1494256997604-768d1f608cac?w=400",
      "https://images.unsplash.com/photo-1530041686259-53d5e1b27a18?w=400",
    ],
  },
  {
    id: "3",
    name: "Luna",
    breed: "Poodle",
    age: 4,
    bio: "Fancy girl who also loves muddy puddles. Multilingual (English, Bark, Tail-wag). Allergic to bad vibes.",
    imageUri: "https://images.unsplash.com/photo-1561037404-61cd46aa615b?w=400",
    distance: 0.8,
    tags: ["Elegant", "Hypoallergenic", "Gentle"],
    ownerName: "Emma",
    photos: [
      "https://images.unsplash.com/photo-1616190261049-eba90599c0c8?w=400",
      "https://images.unsplash.com/photo-1616858744036-eecd28c1d6c3?w=400",
      "https://images.unsplash.com/photo-1582457601528-849b96541d63?w=400",
    ],
  },
  {
    id: "4",
    name: "Cooper",
    breed: "Labrador Retriever",
    age: 5,
    bio: "Certified good boy. Expert at finding the comfiest spot on the couch. Would love a cuddle buddy for rainy days.",
    imageUri: "https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=400",
    distance: 3.1,
    tags: ["Calm", "Loving", "Great with kids"],
    ownerName: "Mike",
    photos: [
      "https://images.unsplash.com/photo-1605568427561-40dd23c2acea?w=400",
      "https://images.unsplash.com/photo-1591160690555-5debfba289f0?w=400",
      "https://images.unsplash.com/photo-1579213838058-1cc4dba27c45?w=400",
    ],
  },
  {
    id: "5",
    name: "Daisy",
    breed: "French Bulldog",
    age: 2,
    bio: "Small dog, BIG personality. I snore but it's cute. Looking for a partner who appreciates sunbathing and gourmet treats.",
    imageUri: "https://images.unsplash.com/photo-1568572933382-74d440642117?w=400",
    distance: 1.7,
    tags: ["Laid-back", "Funny", "Compact size"],
    ownerName: "Lisa",
    photos: [
      "https://images.unsplash.com/photo-1583337130417-3346a1be7dee?w=400",
      "https://images.unsplash.com/photo-1620189507195-68309c04c4d0?w=400",
      "https://images.unsplash.com/photo-1577767573344-c1894c4eed31?w=400",
    ],
  },
  {
    id: "6",
    name: "Rocky",
    breed: "German Shepherd",
    age: 3,
    bio: "Loyal, protective, and a total softie at heart. I love hiking and learning new tricks. Always up for an adventure.",
    imageUri: "https://images.unsplash.com/photo-1589941013453-ec89f33b5e95?w=400",
    distance: 4.2,
    tags: ["Loyal", "Intelligent", "Active"],
    ownerName: "Chris",
    photos: [
      "https://images.unsplash.com/photo-1568393691080-edb7a8e60401?w=400",
      "https://images.unsplash.com/photo-1551717743-49959800b1f6?w=400",
      "https://images.unsplash.com/photo-1567752881298-894bb81f9379?w=400",
    ],
  },
  {
    id: "7",
    name: "Mochi",
    breed: "Shiba Inu",
    age: 1,
    bio: "Such wow. Very floof. Doge philosophy practitioner. My hobbies include looking majestic and judging humans.",
    imageUri: "https://images.unsplash.com/photo-1612535026649-ef618e5a0890?w=400",
    distance: 2.0,
    tags: ["Independent", "Fluffy", "Funny"],
    ownerName: "Yuki",
    photos: [
      "https://images.unsplash.com/photo-1583511655802-41499927e7d4?w=400",
      "https://images.unsplash.com/photo-1593134257782-e89567b7718a?w=400",
      "https://images.unsplash.com/photo-1605588918252-7d04420da6df?w=400",
    ],
  },
  {
    id: "8",
    name: "Rosie",
    breed: "Cavalier King Charles Spaniel",
    age: 3,
    bio: "Professional lap dog and expert napper. Looking for a slow-walk partner and someone to share treats with.",
    imageUri: "https://images.unsplash.com/photo-1576201836106-db1758fd1c97?w=400",
    distance: 0.5,
    tags: ["Affectionate", "Gentle", "Cuddly"],
    ownerName: "Amy",
    photos: [
      "https://images.unsplash.com/photo-1594922033543-89e0d18b8c8d?w=400",
      "https://images.unsplash.com/photo-1583511666372-62fc211f8377?w=400",
      "https://images.unsplash.com/photo-1597633544424-c0f0a5fbe2a5?w=400",
    ],
  },
];

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [myDog, setMyDogState] = useState<MyDog | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [messages, setMessages] = useState<Record<string, Message[]>>({});
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [dislikedIds, setDislikedIds] = useState<Set<string>>(new Set());
  const [isOnboarded, setIsOnboardedState] = useState(false);
  const [filters, setFiltersState] = useState<DogFilters>(DEFAULT_FILTERS);
  const [userLocation, setUserLocation] = useState<LatLng | null>(null);
  const [locationPermission, setLocationPermission] =
    useState<LocationPermission>("undetermined");

  const refreshLocation = useCallback(async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setLocationPermission("denied");
        setUserLocation(null);
        return;
      }
      setLocationPermission("granted");
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setUserLocation({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      });
    } catch {
      setLocationPermission("denied");
      setUserLocation(null);
    }
  }, []);

  useEffect(() => {
    refreshLocation();
  }, [refreshLocation]);

  useEffect(() => {
    const load = async () => {
      try {
        const [
          dogData,
          matchData,
          msgData,
          likedData,
          dislikedData,
          onboarded,
          filterData,
        ] = await Promise.all([
          AsyncStorage.getItem("myDog"),
          AsyncStorage.getItem("matches"),
          AsyncStorage.getItem("messages"),
          AsyncStorage.getItem("likedIds"),
          AsyncStorage.getItem("dislikedIds"),
          AsyncStorage.getItem("isOnboarded"),
          AsyncStorage.getItem("filters"),
        ]);
        if (dogData) setMyDogState(JSON.parse(dogData));
        if (matchData) setMatches(JSON.parse(matchData));
        if (msgData) setMessages(JSON.parse(msgData));
        if (likedData) setLikedIds(new Set(JSON.parse(likedData)));
        if (dislikedData) setDislikedIds(new Set(JSON.parse(dislikedData)));
        if (onboarded) setIsOnboardedState(JSON.parse(onboarded));
        if (filterData)
          setFiltersState({ ...DEFAULT_FILTERS, ...JSON.parse(filterData) });
      } catch (e) {}
    };
    load();
  }, []);

  const setFilters = useCallback(async (f: DogFilters) => {
    setFiltersState(f);
    await AsyncStorage.setItem("filters", JSON.stringify(f));
  }, []);

  const setMyDog = useCallback(async (dog: MyDog) => {
    setMyDogState(dog);
    await AsyncStorage.setItem("myDog", JSON.stringify(dog));
  }, []);

  const setIsOnboarded = useCallback(async (v: boolean) => {
    setIsOnboardedState(v);
    await AsyncStorage.setItem("isOnboarded", JSON.stringify(v));
  }, []);

  const likeDog = useCallback(
    async (dog: DogProfile) => {
      const newLiked = new Set(likedIds);
      newLiked.add(dog.id);
      setLikedIds(newLiked);
      await AsyncStorage.setItem("likedIds", JSON.stringify([...newLiked]));

      const matchChance = Math.random() > 0.4;
      if (matchChance) {
        const newMatch: Match = {
          id: `match_${dog.id}_${Date.now()}`,
          dog,
          matchedAt: new Date(),
          unread: 0,
        };
        setMatches((prev) => {
          const updated = [newMatch, ...prev];
          AsyncStorage.setItem("matches", JSON.stringify(updated));
          return updated;
        });
        return true;
      }
      return false;
    },
    [likedIds]
  );

  const dislikeDog = useCallback(
    async (dog: DogProfile) => {
      const newDisliked = new Set(dislikedIds);
      newDisliked.add(dog.id);
      setDislikedIds(newDisliked);
      await AsyncStorage.setItem("dislikedIds", JSON.stringify([...newDisliked]));
    },
    [dislikedIds]
  );

  const unlikeDog = useCallback(
    async (dog: DogProfile) => {
      // Remove from liked set
      const newLiked = new Set(likedIds);
      newLiked.delete(dog.id);
      setLikedIds(newLiked);
      await AsyncStorage.setItem("likedIds", JSON.stringify([...newLiked]));

      // If there was a match with this dog, remove it and its messages
      setMatches((prev) => {
        const matchToRemove = prev.find((m) => m.dog.id === dog.id);
        const updated = prev.filter((m) => m.dog.id !== dog.id);
        AsyncStorage.setItem("matches", JSON.stringify(updated));
        if (matchToRemove) {
          setMessages((msgs) => {
            const { [matchToRemove.id]: _removed, ...rest } = msgs;
            AsyncStorage.setItem("messages", JSON.stringify(rest));
            return rest;
          });
        }
        return updated;
      });
    },
    [likedIds]
  );

  const undislikeDog = useCallback(
    async (dog: DogProfile) => {
      const newDisliked = new Set(dislikedIds);
      newDisliked.delete(dog.id);
      setDislikedIds(newDisliked);
      await AsyncStorage.setItem("dislikedIds", JSON.stringify([...newDisliked]));
    },
    [dislikedIds]
  );

  const sendMessage = useCallback(
    async (matchId: string, text: string) => {
      const newMsg: Message = {
        id: `msg_${Date.now()}`,
        matchId,
        senderId: "me",
        text,
        sentAt: new Date(),
      };

      setMessages((prev) => {
        const existing = prev[matchId] || [];
        const updated = { ...prev, [matchId]: [...existing, newMsg] };
        AsyncStorage.setItem("messages", JSON.stringify(updated));
        return updated;
      });

      setMatches((prev) => {
        const updated = prev.map((m) =>
          m.id === matchId ? { ...m, lastMessage: text } : m
        );
        AsyncStorage.setItem("matches", JSON.stringify(updated));
        return updated;
      });

      setTimeout(() => {
        const match = matches.find((m) => m.id === matchId);
        if (!match) return;
        const replies = [
          `Woof! ${match.dog.name} is so excited to hear from you!`,
          `*tail wagging intensifies*`,
          `${match.dog.name} gives you the biggest puppy eyes`,
          `Bark bark! (Translation: Tell me more!)`,
          `${match.dog.name} wants to go on a park date!`,
        ];
        const replyMsg: Message = {
          id: `msg_${Date.now() + 1}`,
          matchId,
          senderId: matchId,
          text: replies[Math.floor(Math.random() * replies.length)],
          sentAt: new Date(),
        };
        setMessages((prev) => {
          const existing = prev[matchId] || [];
          const updated = { ...prev, [matchId]: [...existing, replyMsg] };
          AsyncStorage.setItem("messages", JSON.stringify(updated));
          return updated;
        });
        setMatches((prev) => {
          const updated = prev.map((m) =>
            m.id === matchId
              ? { ...m, lastMessage: replyMsg.text, unread: (m.unread || 0) + 1 }
              : m
          );
          AsyncStorage.setItem("matches", JSON.stringify(updated));
          return updated;
        });
      }, 2000 + Math.random() * 2000);
    },
    [matches]
  );

  return (
    <AppContext.Provider
      value={{
        myDog,
        setMyDog,
        matches,
        messages,
        likedIds,
        dislikedIds,
        likeDog,
        dislikeDog,
        unlikeDog,
        undislikeDog,
        sendMessage,
        isOnboarded,
        setIsOnboarded,
        filters,
        setFilters,
        userLocation,
        locationPermission,
        refreshLocation,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
};

export { SAMPLE_DOGS };
