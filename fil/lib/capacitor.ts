
'use client';

import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

// Check if app is running in native environment
export const isNative = () => {
  return Capacitor.isNativePlatform();
};

// Check if running on mobile device
export const isMobile = () => {
  return Capacitor.getPlatform() === 'android' || Capacitor.getPlatform() === 'ios';
};

// Get platform name
export const getPlatform = () => {
  return Capacitor.getPlatform();
};

// Enhanced file saving with Capacitor
export const saveImageToGallery = async (canvas: HTMLCanvasElement, fileName: string) => {
  try {
    if (isNative()) {
      // Convert canvas to blob
      return new Promise<boolean>((resolve) => {
        canvas.toBlob(async (blob) => {
          if (!blob) {
            resolve(false);
            return;
          }

          try {
            // Convert blob to base64
            const reader = new FileReader();
            reader.onloadend = async () => {
              try {
                const base64Data = (reader.result as string).split(',')[1];
                
                // Save to device storage
                const result = await Filesystem.writeFile({
                  path: `ROX/${fileName}`,
                  data: base64Data,
                  directory: Directory.Documents,
                  recursive: true
                });

                console.log('✅ File saved to:', result.uri);
                
                // Try to save to external storage (Android Gallery)
                if (getPlatform() === 'android') {
                  try {
                    await Filesystem.writeFile({
                      path: `Pictures/ROX/${fileName}`,
                      data: base64Data,
                      directory: Directory.ExternalStorage,
                      recursive: true
                    });
                    console.log('✅ File also saved to Android Gallery');
                  } catch (galleryError) {
                    console.log('Gallery save failed, but Documents save succeeded');
                  }
                }

                // Haptic feedback
                await Haptics.impact({ style: ImpactStyle.Medium });
                resolve(true);
              } catch (error) {
                console.error('❌ Capacitor file save error:', error);
                resolve(false);
              }
            };
            reader.readAsDataURL(blob);
          } catch (error) {
            console.error('❌ File reader error:', error);
            resolve(false);
          }
        }, 'image/jpeg', 0.95);
      });
    } else {
      // Fallback for web/PWA
      return new Promise<boolean>((resolve) => {
        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = fileName;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            resolve(true);
          } else {
            resolve(false);
          }
        }, 'image/jpeg', 0.95);
      });
    }
  } catch (error) {
    console.error('❌ Save image error:', error);
    return false;
  }
};

// Enhanced sharing with Capacitor
export const shareImage = async (canvas: HTMLCanvasElement, title: string, text: string, fileName: string) => {
  try {
    if (isNative()) {
      // Convert canvas to blob
      return new Promise<boolean>((resolve) => {
        canvas.toBlob(async (blob) => {
          if (!blob) {
            resolve(false);
            return;
          }

          try {
            // Convert blob to base64
            const reader = new FileReader();
            reader.onloadend = async () => {
              try {
                const base64Data = (reader.result as string);
                
                // Share using Capacitor Share plugin
                await Share.share({
                  title: title,
                  text: text,
                  url: base64Data,
                  dialogTitle: title
                });

                // Haptic feedback
                await Haptics.impact({ style: ImpactStyle.Light });
                resolve(true);
              } catch (error) {
                console.error('❌ Capacitor share error:', error);
                resolve(false);
              }
            };
            reader.readAsDataURL(blob);
          } catch (error) {
            console.error('❌ File reader error:', error);
            resolve(false);
          }
        }, 'image/jpeg', 0.95);
      });
    } else {
      // Fallback for web
      if (navigator.share) {
        return new Promise<boolean>((resolve) => {
          canvas.toBlob(async (blob) => {
            if (blob) {
              try {
                const file = new File([blob], fileName, { type: 'image/jpeg' });
                await navigator.share({
                  title: title,
                  text: text,
                  files: [file]
                });
                resolve(true);
              } catch (error) {
                console.error('Web share error:', error);
                resolve(false);
              }
            } else {
              resolve(false);
            }
          }, 'image/jpeg', 0.95);
        });
      } else {
        // Download as fallback
        return saveImageToGallery(canvas, fileName);
      }
    }
  } catch (error) {
    console.error('❌ Share image error:', error);
    return false;
  }
};

// Enhanced WhatsApp sharing for native
export const shareToWhatsApp = async (canvas: HTMLCanvasElement, message: string, fileName: string) => {
  try {
    if (isNative()) {
      // First save the image, then share with WhatsApp
      const saved = await saveImageToGallery(canvas, fileName);
      
      if (saved) {
        // Open WhatsApp with message
        const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
        
        // On native, we can't directly attach files to WhatsApp, so we save and instruct
        await Share.share({
          title: 'فاتورة ROX',
          text: `${message}\n\n📁 تم حفظ ملف الفاتورة في المجلدات\n📱 قم بإرفاق الصورة مع هذه الرسالة`,
          url: whatsappUrl,
          dialogTitle: 'مشاركة الفاتورة'
        });
        
        return true;
      }
      return false;
    } else {
      // Web fallback
      const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
      window.open(whatsappUrl, '_blank');
      return true;
    }
  } catch (error) {
    console.error('❌ WhatsApp share error:', error);
    return false;
  }
};

// Haptic feedback helper
export const triggerHaptic = async (style: 'light' | 'medium' | 'heavy' = 'light') => {
  try {
    if (isNative()) {
      const impactStyle = style === 'light' ? ImpactStyle.Light : 
                         style === 'medium' ? ImpactStyle.Medium : ImpactStyle.Heavy;
      await Haptics.impact({ style: impactStyle });
    }
  } catch (error) {
    console.log('Haptic feedback not available');
  }
};

// App info helper
export const getAppInfo = () => {
  return {
    platform: getPlatform(),
    isNative: isNative(),
    isMobile: isMobile(),
    version: '1.0.0'
  };
};
