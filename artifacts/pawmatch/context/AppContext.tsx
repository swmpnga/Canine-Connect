import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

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

export function filterDogs(dogs: DogProfile[], f: DogFilters): DogProfile[] {
  return dogs.filter(
    (d) =>
      d.distance <= f.maxDistance &&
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
  sendMessage: (matchId: string, text: string) => void;
  isOnboarded: boolean;
  setIsOnboarded: (v: boolean) => void;
  filters: DogFilters;
  setFilters: (f: DogFilters) => void;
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
        sendMessage,
        isOnboarded,
        setIsOnboarded,
        filters,
        setFilters,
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
