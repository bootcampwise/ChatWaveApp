import { useChatMedia } from "@/hooks/useChatMedia";
import { Cairo_500Medium, Cairo_600SemiBold, useFonts } from "@expo-google-fonts/cairo";
import {
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";


interface ShareOption {
  id: string;
  icon: any;
  title: string;
  subtitle: string;
  onPress: () => void;
}

interface ShareContentModalProps {
  visible: boolean;
  onClose: () => void;
}

export default function ShareContentModal({ visible, onClose }: ShareContentModalProps) {
  const [fontsLoaded] = useFonts({
    Cairo_600SemiBold,
    Cairo_500Medium

  });

  const {
    takePhoto,
    pickMedia,
    pickDocument,
    fetchContacts,
    getLocation,
    loading
  } = useChatMedia();

  if (!fontsLoaded) return null;

  // Now your handlers work perfectly
  const handleCamera = async () => {
    onClose();
    const result = await takePhoto();
    if (result) {
      // Send to chat or upload
      console.log("Photo taken:", result.uri);
      // Example: sendMessage({ type: 'image', uri: result.uri })
    }
  };

  const handleMedia = async () => {
    onClose();
    const result = await pickMedia();
    if (result) {
      console.log("Media picked:", result);
      // Handle image/video
    }
  };

  const handleDocuments = async () => {
    onClose();
    const result = await pickDocument();
    if (result) {
      console.log("Document picked:", result.name);
    }
  };

  const handleContact = async () => {
    onClose();
    const contacts = await fetchContacts();
    if (contacts) {
      console.log("Contacts loaded:", contacts.length);
      // Show contact picker sheet next
    }
  };

  const handleLocation = async () => {
    onClose();
    const location = await getLocation();
    if (location) {
      console.log("Location:", location.coords);
      // Send location message
    }
  };


  const handlePoll = async () => {
    onClose();
    console.log("pool");

  };

  const shareOptions: ShareOption[] = [
    {
      id: "camera",
      icon: require("../assets/images/camera.png"),
      title: "Camera",
      subtitle: "",
      onPress: handleCamera,
    },
    {
      id: "documents",
      icon: require("../assets/images/docs.png"),
      title: "Documents",
      subtitle: "Share your files",
      onPress: handleDocuments,
    },
    {
      id: "poll",
      icon: require("../assets/images/pool.png"),
      title: "Create a poll",
      subtitle: "Create a poll for any query",
      onPress: handlePoll,
    },
    {
      id: "media",
      icon: require("../assets/images/media.png"),
      title: "Media",
      subtitle: "Share photos and videos",
      onPress: handleMedia,
    },
    {
      id: "contact",
      icon: require("../assets/images/contacts.png"),
      title: "Contact",
      subtitle: "Share your contacts",
      onPress: handleContact,
    },
    {
      id: "location",
      icon: require("../assets/images/location.png"),
      title: "Location",
      subtitle: "Share your location",
      onPress: handleLocation,
    },
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.modalContainer} onPress={(e) => e.stopPropagation()}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeButton}
              activeOpacity={0.7}
            >
              <Image
                source={require("../assets/images/cross.png")}
                style={styles.closeIcon}
              />
            </TouchableOpacity>
            <View style={styles.titleContainer}>
              <Text style={styles.title}>Share Content</Text>
            </View>
            <View style={styles.placeholder} />
          </View>

          {/* Options List */}
          <View style={styles.optionsList}>
            {shareOptions.map((option) => (
              <TouchableOpacity
                key={option.id}
                style={styles.optionItem}
                onPress={option.onPress}
                activeOpacity={0.7}
              >
                <View style={styles.iconContainer}>
                  <Image source={option.icon} style={styles.optionIcon} />
                </View>
                <View style={styles.optionTextContainer}>
                  <Text style={styles.optionTitle}>{option.title}</Text>
                  {option.subtitle ? (
                    <Text style={styles.optionSubtitle}>{option.subtitle}</Text>
                  ) : null}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContainer: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: 572, // Fixed height as requested
    paddingVertical: 24, // Vertical padding 24
    paddingBottom: 40, // Bottom padding 40
    paddingHorizontal: 24,
    width: "100%", // Full width
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between", // Spread items to center title
    marginBottom: 32,
  },
  closeButton: {
    width: 24,
    height: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  closeIcon: {
    width: 10,
    height: 10,
    tintColor: "#000E08",
  },
  titleContainer: {
    flex: 1,
    alignItems: "center",
    marginRight: 24,
  },
  title: {
    fontFamily: "Cairo_500Medium",
    fontSize: 16,
    fontWeight: 'bold',
    color: "#000E08",
    lineHeight: 16,
    textAlign: "center",
  },
  placeholder: {
    width: 0,
  },
  optionsList: {
    gap: 24,
  },
  optionItem: {
    flexDirection: "row",
    alignItems: "center",
    height: 54,

  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#F2F8F7",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  optionIcon: {
    width: 24,
    height: 24,
    tintColor: "#797C7B",
    resizeMode: "contain",
  },
  optionTextContainer: {
    flex: 1,
    justifyContent: "center",
  },
  optionTitle: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 14,
    fontWeight: "bold",
    color: "#000E08",
    lineHeight: 14,
    // marginBottom: 4,
  },
  optionSubtitle: {
    // fontFamily: "Cairo_600SemiBold",
    fontSize: 12,
    fontWeight: "400",
    color: "#797C7B",
    lineHeight: 12,
    marginTop: 2,
  },
});

