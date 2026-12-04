import { useCallback, useEffect, useRef } from 'react';
import { imageService } from '../services/imageService';

/**
 * Tracks the images uploaded during an editor session and deletes them when the editor
 * unmounts without saving, so abandoned drafts leave no orphaned files behind.
 *
 * The uploads live in a ref and the cleanup is registered once, on mount. Keying the effect
 * on the upload list instead makes React run the previous cleanup on every new upload, which
 * deleted each earlier image of the session while the content still referenced it.
 */
export const useUploadedImageCleanup = () => {
    const uploadedImages = useRef<string[]>([]);
    const isSaved = useRef(false);

    useEffect(() => {
        const images = uploadedImages.current;
        const saved = isSaved;
        return () => {
            if (saved.current) return;
            images.forEach(url => {
                imageService.deleteImage(url).catch(err =>
                    console.error(`Failed to cleanup image ${url}:`, err)
                );
            });
        };
    }, []);

    const trackUpload = useCallback((url: string) => {
        uploadedImages.current.push(url);
    }, []);

    const markSaved = useCallback(() => {
        isSaved.current = true;
    }, []);

    return { trackUpload, markSaved };
};
