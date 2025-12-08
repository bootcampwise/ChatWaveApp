import { Colors, Fonts } from "@/constants/Color";
import { ResizeMode, Video } from "expo-av";
import React, { useRef, useState } from "react";
import {
    ActivityIndicator,
    StyleSheet,
    Text,
    View,
} from "react-native";

interface VideoPlayerProps {
  videoUrl: string;
  isSender: boolean;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = React.memo(({ videoUrl, isSender }) => {
  const videoRef = useRef<Video>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const handleLoadStart = () => {
    setIsLoading(true);
    setHasError(false);
  };

  const handleLoad = () => {
    setIsLoading(false);
  };

  const handleError = () => {
    setIsLoading(false);
    setHasError(true);
  };

  return (
    <View style={isSender ? styles.videoContainerSender : styles.videoContainerReceiver}>
      <Video
        ref={videoRef}
        style={styles.video}
        source={{ uri: videoUrl }}
        useNativeControls
        resizeMode={ResizeMode.CONTAIN}
        isLooping={false}
        shouldPlay={false}
        onLoadStart={handleLoadStart}
        onLoad={handleLoad}
        onError={handleError}
      />
      {isLoading && !hasError && (
        <View style={styles.videoLoadingOverlay}>
          <ActivityIndicator size="large" color={isSender ? Colors.white : Colors.primary} />
        </View>
      )}
      {hasError && (
        <View style={styles.videoErrorOverlay}>
          <Text style={styles.videoErrorText}>Unable to load video</Text>
        </View>
      )}
    </View>
  );
});

VideoPlayer.displayName = "VideoPlayer";

const styles = StyleSheet.create({
  videoContainerReceiver: {
    width: 250,
    height: 200,
    backgroundColor: Colors.black,
    borderRadius: 12,
    overflow: "hidden",
    marginVertical: 8,
    alignSelf: "flex-start",
  },
  videoContainerSender: {
    width: 250,
    height: 200,
    backgroundColor: Colors.black,
    borderRadius: 12,
    overflow: "hidden",
    marginVertical: 8,
    alignSelf: "flex-end",
  },
  video: {
    width: "100%",
    height: "100%",
  },
  videoLoadingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.7)",
  },
  videoErrorOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.8)",
  },
  videoErrorText: {
    color: Colors.white,
    fontSize: 14,
    fontFamily: Fonts.bodyAlt,
    textAlign: "center",
  },
});

