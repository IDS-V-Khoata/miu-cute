"use client";

import Loading from "@/components/Loading";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import Modal from "@/components/Modals";
import { RiDeleteBin6Line, RiZoomInLine } from "react-icons/ri";
import Link from "next/link";
import { Box, ButtonCustom } from "@/app/components/Form";
import Folders, { Folder } from "@/app/components/images/Folders";
import { IoFilter } from "react-icons/io5";
import { MdFilterListOff } from "react-icons/md";

const PAGE_SIZE = 8;

interface PhotoInterface {
    asset_id: string;
    secure_url: string;
    asset_folder: string;
    public_id: string;
    display_name: string;
    format: string;
}

export default function Child() {
    const [photos, setPhotos] = useState<PhotoInterface[]>([]);
    const [urlDetail, setUrlDetail] = useState<string>("");
    const [allImages, setAllImages] = useState<string[]>([]);
    const [visibleImages, setVisibleImages] = useState<string[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [isShowCentryDetail, setIsShowCentryDetail] = useState(false);
    const [isShowDeleteModal, setIsShowDeleteModal] = useState(false);
    const [photoToDelete, setPhotoToDelete] = useState<PhotoInterface | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const loadMoreRef = useRef<HTMLDivElement | null>(null);
    const [folders, setFolders] = useState<Folder[]>([]);
    const [selectedFolder, setSelectedFolder] = useState<Folder | null>(null);
    const [selectedSubFolder, setSelectedSubFolder] = useState<Folder | null>(null);
    const [subFolders, setSubFolders] = useState<Folder[]>([]);

    const handleSelectFolder = (folder: Folder) => {
        setSelectedFolder(folder);
        setSelectedSubFolder(null);
    };

    const fetchFolders = useCallback(() => {
        fetch("/api/cloudinary/control-folder")
            .then(async (res) => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return res.json();
            })
            .then((data: Folder[]) => setFolders(data))
            .catch((err) => console.error("Fetch folders failed:", err));
    }, []);

    useEffect(() => {
        fetchFolders();
    }, [fetchFolders]);
    const fetchSubFolders = useCallback(() => {
        if (!selectedFolder?.name) {
            setSubFolders([]);
            return;
        }

        fetch(`/api/cloudinary/control-folder/sub-folders/${encodeURIComponent(selectedFolder.name)}`)
            .then(async (res) => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return res.json();
            })
            .then((data: Folder[]) => setSubFolders(data))
            .catch((err) => console.error("Fetch sub folders failed:", err));
    }, [selectedFolder]);

    useEffect(() => {
        fetchSubFolders();
    }, [fetchSubFolders]);

    const fetchPhotos = useCallback((folder?: string, subfolder?: string) => {
        setLoading(true);

        const params = new URLSearchParams();
        if (folder) params.set("folder", folder);
        if (subfolder) params.set("subfolder", subfolder);
        const query = params.toString();

        fetch(`/api/cloudinary/control-image${query ? `?${query}` : ""}`)
            .then(async (res) => {
                if (!res.ok) {
                    throw new Error(`HTTP ${res.status}`);
                }

                return res.json();
            })
            .then(setPhotos)
            .catch((err) => {
                console.error("Fetch photos failed:", err);
            })
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        fetchPhotos();
    }, [fetchPhotos]);

    const handleOpenDeleteModal = useCallback((photo: PhotoInterface) => {
        setPhotoToDelete(photo);
        setIsShowDeleteModal(true);
    }, []);

    const handleCloseDeleteModal = useCallback(() => {
        if (isDeleting) return;
        setIsShowDeleteModal(false);
        setPhotoToDelete(null);
    }, [isDeleting]);

    const handleDelete = useCallback(async () => {
        if (!photoToDelete?.public_id) return;

        const deletedPublicId = photoToDelete.public_id;

        setIsDeleting(true);

        try {
            const response = await fetch("/api/cloudinary/control-image", {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ publicId: deletedPublicId }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || `HTTP ${response.status}`);
            }

            if (data.result?.result !== "ok") {
                throw new Error("Image not found on Cloudinary");
            }

            setPhotos((prev) => prev.filter((photo) => photo.public_id !== deletedPublicId));

            if (urlDetail === photoToDelete.secure_url) {
                setIsShowCentryDetail(false);
                setUrlDetail("");
            }

            setIsShowDeleteModal(false);
            setPhotoToDelete(null);
        } catch (error) {
            console.error("Delete image failed:", error);
            alert(error instanceof Error ? error.message : "Delete image failed");
        } finally {
            setIsDeleting(false);
        }
    }, [photoToDelete, urlDetail]);

    // Generate images
    useEffect(() => {
        const shuffled = Array.from({ length: 195 }, (_, index) => {
            const imageNumber = index + 1;

            const type =
                imageNumber === 13 || imageNumber === 18
                    ? "png"
                    : "jpg";

            return `/assets/images/Image/${imageNumber}.${type}`;
        });

        shuffled.sort(() => Math.random() - 0.5);

        setAllImages(shuffled);
        setVisibleImages(shuffled.slice(0, PAGE_SIZE));
    }, []);

    // Infinite scroll
    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                const first = entries[0];

                if (
                    first.isIntersecting &&
                    visibleImages.length < allImages.length
                ) {
                    loadMore();
                }
            },
            {
                threshold: 1,
            }
        );

        const currentRef = loadMoreRef.current;

        if (currentRef) {
            observer.observe(currentRef);
        }

        return () => {
            if (currentRef) {
                observer.unobserve(currentRef);
            }
        };
    }, [visibleImages, allImages]);

    const loadMore = () => {
        const nextImages = allImages.slice(0, visibleImages.length + PAGE_SIZE);

        setVisibleImages(nextImages);
    };

    return (
        <>
            <Loading isOpen={loading || isDeleting} />
            <div className="px-4">
                <Box className="p-4 mb-8 shadow-lg max-w-4xl">
                    <p className="font-bold mb-2">Filter</p>
                    <Folders
                        folders={folders}
                        subFolders={subFolders}
                        selectedFolder={selectedFolder}
                        selectedSubFolder={selectedSubFolder}
                        onSelectFolder={handleSelectFolder}
                        onSelectSubFolder={setSelectedSubFolder}
                    />
                    <div className="mt-4 flex justify-end gap-4">
                        <ButtonCustom
                            icon={MdFilterListOff}
                            text="Clear Filter"
                            primary="secondary"
                            handleClick={() => {
                                setSelectedFolder(null);
                                setSelectedSubFolder(null);
                                fetchPhotos();
                            }}
                        />
                        <ButtonCustom
                            icon={IoFilter}
                            text="Apply Filter"
                            primary="primary"
                            handleClick={() => {
                                if (!selectedFolder?.name) return;
                                fetchPhotos(
                                    selectedFolder.name,
                                    selectedSubFolder?.name
                                );
                            }}
                        />
                    </div>
                </Box>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 px-4 pb-8">
                {photos.map((photo: PhotoInterface) => (
                    <Box key={photo.asset_id} className="p-2">
                        <div
                            onClick={() => {
                                setLoading(true);
                                setUrlDetail(photo.secure_url);
                                setIsShowCentryDetail(true);
                            }}
                            className="group relative aspect-square overflow-hidden rounded cursor-pointer"
                        >
                            {/* Overlay */}
                            <div className="absolute z-50 inset-0 bg-black/30 opacity-0 hover:opacity-100 transition-opacity duration-300 flex items-center justify-center text-white text-lg font-bold">
                                <RiZoomInLine size={28} />
                            </div>
                            <Image
                                src={photo.secure_url}
                                alt={photo.asset_id}
                                fill
                                objectFit="contain"
                                sizes="
                                (max-width: 768px) 100vw,
                                (max-width: 1200px) 50vw,
                                33vw
                            "
                                loading="eager"
                                priority={Number(photo.asset_id) < 30}
                                className="object-cover group-hover:scale-110 transition-transform duration-500"
                                onLoad={() => setLoading(false)}
                            />
                        </div>
                        <div className="z-80 flex justify-between mt-2">
                            <div>
                                <p className="text-[12px] font-bold self-end">Name : {photo.display_name}.{photo.format}</p>
                                <p className="text-[12px] font-bold self-end">Category : {photo.asset_folder}</p>
                            </div>
                            <ButtonCustom
                                size="small"
                                text=""
                                primary="secondary"
                                icon={RiDeleteBin6Line}
                                handleClick={() => handleOpenDeleteModal(photo)}
                            />
                        </div>
                    </Box>
                ))}
            </div>


            {/* Trigger Load More */}

            <div
                ref={loadMoreRef}
                className="h-10 flex items-center justify-center"
            >
                {photos.length < allImages.length ? (
                    <p className="text-gray-500">
                        Loading more...
                    </p>
                ) : (
                    <p className="text-gray-400">
                        No more images
                    </p>
                )}
            </div>
            {/* Modal */}
            <Modal
                isOpen={isShowCentryDetail}
                onCloseModal={() => setIsShowCentryDetail(false)}
                title=""
                size="large"
            >
                <div className="p-2">
                    <div className="relative w-full aspect-square">
                        <Image
                            src={urlDetail}
                            alt="Preview image"
                            fill
                            className="object-cover rounded"
                            onLoad={() => setLoading(false)}
                            sizes="
                            (max-width: 768px) 100vw,
                            (max-width: 1200px) 50vw,
                            33vw
                        "
                        />
                    </div>
                </div>
                <div className="mt-2 px-2">
                    <Link target="_blank" rel="noopener noreferrer"
                        href="https://www.facebook.com/vy.truong.101653/"
                        className="text-white"
                    >
                        Miu Kute
                    </Link>
                </div>
            </Modal>
            <Modal
                isOpen={isShowDeleteModal}
                onCloseModal={handleCloseDeleteModal}
                title=""
                size="medium"
            >
                <div className="mt-2">
                    <p className="text-white">Are you sure you want to delete this image?</p>
                    {photoToDelete && (
                        <p className="mt-2 text-white break-all">
                            {photoToDelete.public_id}
                        </p>
                    )}
                    <div className="mt-4 flex justify-end gap-2">
                        <ButtonCustom
                            size="small"
                            text="Cancel"
                            primary="secondary"
                            handleClick={handleCloseDeleteModal}
                        />
                        <ButtonCustom
                            primary="danger"
                            size="small"
                            text={isDeleting ? "Deleting..." : "Delete"}
                            handleClick={handleDelete}
                        />
                    </div>
                </div>
            </Modal>
        </>
    );
}