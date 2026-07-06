"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Box, ButtonCustom, InputForm } from "../Form";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleXmark, faImage } from "@fortawesome/free-solid-svg-icons";
import { LuImageUp } from "react-icons/lu";
import Loading from "@/components/Loading";
import Modal from "../Modals";
import Folders, { type Folder } from "./Folders";
import { FiFolderPlus } from "react-icons/fi";

const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

function getNameWithoutExtension(fileName: string): string {
    const lastDot = fileName.lastIndexOf(".");
    return lastDot > 0 ? fileName.slice(0, lastDot) : fileName;
}

function sanitizePublicId(name: string): string {
    return name
        .trim()
        .replace(/[^a-zA-Z0-9_\-\u00C0-\u024F\u1E00-\u1EFF\s]/g, "")
        .replace(/\s+/g, "-")
        .slice(0, 100);
}

function getCloudinaryErrorMessage(message: string): string {
    if (message.includes("cloud_name mismatch") || message.includes("Invalid cloud_name")) {
        return "Cloud name sai. Vào Cloudinary Dashboard → Product Environment, copy đúng Cloud name vào .env.local";
    }
    if (message.includes("Upload preset not found")) {
        return "Upload preset không tồn tại. Tạo preset Unsigned tại Settings → Upload → Upload presets";
    }
    if (message.includes("Unknown API key")) {
        return "Cấu hình Cloudinary không đúng. Kiểm tra lại CLOUDINARY_CLOUD_NAME và UPLOAD_PRESET trong .env.local";
    }
    return message;
}

export default function UploadImage() {
    const inputRef = useRef<HTMLInputElement>(null);
    const [image, setImage] = useState<string | null>(null);
    const [file, setFile] = useState<File | null>(null);
    const [imageName, setImageName] = useState("");
    const [savedPath, setSavedPath] = useState<string | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isShowCreateFolderModal, setIsShowCreateFolderModal] = useState(false);
    const [folderName, setFolderName] = useState("");
    const [isCreating, setIsCreating] = useState(false);
    const [folders, setFolders] = useState<Folder[]>([]);
    const [selectedFolder, setSelectedFolder] = useState<Folder | null>(null);
    const [selectedSubFolder, setSelectedSubFolder] = useState<Folder | null>(null);
    const [subFolders, setSubFolders] = useState<Folder[]>([]);

    const uploadFolder = selectedSubFolder?.path ?? selectedFolder?.path ?? null;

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
    }, [selectedFolder?.name]);

    useEffect(() => {
        if (!selectedFolder?.name) {
            setSubFolders([]);
            setSelectedSubFolder(null);
            return;
        }

        setSelectedSubFolder(null);
        fetchSubFolders();
    }, [selectedFolder?.name, fetchSubFolders]);

    const isConfigured = Boolean(CLOUD_NAME && UPLOAD_PRESET);
    const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = event.target.files?.[0];
        if (!selectedFile) return;

        setFile(selectedFile);
        setImageName(getNameWithoutExtension(selectedFile.name));
        setSavedPath(null);
        setError(null);

        const reader = new FileReader();
        reader.onload = (e) => setImage(e.target?.result as string);
        reader.readAsDataURL(selectedFile);
    };

    const removeImage = () => {
        setImage(null);
        setFile(null);
        setImageName("");
        setSavedPath(null);
        setError(null);
        if (inputRef.current) inputRef.current.value = "";
    };

    const handleSave = async () => {
        if (!file || isUploading || !isConfigured) return;

        if (!uploadFolder) {
            setError("Vui lòng chọn folder (hoặc sub-folder) trước khi upload");
            return;
        }

        const publicId = sanitizePublicId(imageName) || `image-${Date.now()}`;

        setIsUploading(true);
        setError(null);

        try {
            const formData = new FormData();
            formData.append("file", file);
            formData.append("upload_preset", UPLOAD_PRESET!);
            formData.append("folder", uploadFolder);
            formData.append("public_id", publicId);

            const response = await fetch(
                `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
                { method: "POST", body: formData }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    getCloudinaryErrorMessage(data.error?.message || "Upload thất bại")
                );
            }

            setSavedPath(data.secure_url);
            setImageName(publicId);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Upload thất bại");
        } finally {
            setIsUploading(false);
        }
    };

    const handleCreateFolder = async () => {
        const trimmedName = folderName.trim();
        if (!trimmedName) return;

        const parentPath = selectedSubFolder?.path ?? selectedFolder?.path;

        setIsCreating(true);
        setError(null);
        try {
            const response = await fetch("/api/cloudinary/control-folder", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    folderName: trimmedName,
                    ...(parentPath ? { rootFolder: parentPath } : {}),
                }),
            });
            const data = await response.json();
            if (!response.ok) {
                throw new Error(
                    typeof data.error === "string"
                        ? data.error
                        : data.error?.message || "Create folder thất bại"
                );
            }
            fetchFolders();
            if (selectedFolder?.name) {
                fetchSubFolders();
            }
            handleCloseCreateFolderModal();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Create folder thất bại");
        } finally {
            setIsCreating(false);
        }
    };

    function handleCloseCreateFolderModal(): void {
        setIsShowCreateFolderModal(false);
        setFolderName("");
    }

    return (
        <>
            <Loading isOpen={isUploading} />
            <Box className="w-full max-w-lg p-4 bg-white rounded-xl">
                <div className="w-full flex justify-end mb-4">
                    <ButtonCustom
                        icon={FiFolderPlus}
                        text="Create New Folder"
                        handleClick={() => setIsShowCreateFolderModal(true)}
                    />
                </div>
                <Folders
                    folders={folders}
                    subFolders={subFolders}
                    selectedFolder={selectedFolder}
                    selectedSubFolder={selectedSubFolder}
                    onSelectFolder={handleSelectFolder}
                    onSelectSubFolder={setSelectedSubFolder}
                />
            </Box>
            <Box className="max-w-xl shadow-2xl p-4 bg-white rounded-xl mb-8">
                {!isConfigured && (
                    <p className="mb-4 text-sm text-amber-600 bg-amber-50 border border-amber-200 rounded-lg p-3">
                        Thiếu cấu hình Cloudinary. Thêm vào <code>.env.local</code>:
                        <br />
                        <code>NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=...</code>
                        <br />
                        <code>NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=...</code>
                    </p>
                )}

                <div className="flex flex-col items-center justify-center space-y-4 p-4 border-2 border-dashed rounded-2xl bg-white">
                    {!image ? (
                        <label className="flex flex-col items-center justify-center cursor-pointer h-64 w-64 p-6 rounded-xl bg-gray-100 hover:bg-gray-200 transition">
                            <FontAwesomeIcon className="text-3xl" icon={faImage} />
                            <span className="mt-2 text-sm text-gray-500">Chọn ảnh</span>
                            <input
                                ref={inputRef}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleImageUpload}
                            />
                        </label>
                    ) : (
                        <div className="relative">
                            <Image
                                src={image}
                                alt="Preview"
                                width={256}
                                height={256}
                                className="h-64 w-64 object-cover rounded-xl shadow-lg"
                            />
                            <button
                                onClick={removeImage}
                                className="cursor-pointer absolute top-2 right-2 bg-white rounded-full flex items-center justify-center shadow-md hover:bg-gray-100 p-1"
                            >
                                <FontAwesomeIcon icon={faCircleXmark} />
                            </button>
                        </div>
                    )}
                </div>

                {file && (
                    <div className="flex flex-col gap-3 mt-3">
                        {uploadFolder ? (
                            <p className="text-sm text-gray-600">
                                Upload vào: <span className="font-medium">{uploadFolder}</span>
                            </p>
                        ) : (
                            <p className="text-sm text-amber-600">
                                Chọn root folder hoặc sub-folder ở trên trước khi lưu ảnh
                            </p>
                        )}
                        <InputForm
                            name="imageName"
                            autoComplete="off"
                            type="text"
                            placeholder="Tên ảnh mới"
                            value={imageName}
                            changeValue={setImageName}
                        />
                        <ButtonCustom
                            primary="primary"
                            block
                            text={isUploading ? "Đang lưu..." : "Lưu ảnh"}
                            icon={LuImageUp}
                            handleClick={handleSave}
                        />
                    </div>
                )}

                {error && <p className="mt-2 text-sm text-red-500">{error}</p>}

                {savedPath && (
                    <p className="mt-2 text-sm text-green-500">
                        Đã lưu trên Cloudinary:{" "}
                        <a
                            href={savedPath}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium underline break-all"
                        >
                            {savedPath}
                        </a>
                    </p>
                )}
            </Box>
            <Modal
                isOpen={isShowCreateFolderModal}
                onCloseModal={handleCloseCreateFolderModal}
                title="Create New Folder"
                size="medium"
            >
                <div className="mt-2">
                    <p className="mb-3 text-sm text-gray-600">
                        Tạo trong:{" "}
                        <span className="font-medium">
                            {selectedSubFolder?.path ?? selectedFolder?.path ?? "albums"}
                        </span>
                    </p>
                    <InputForm name="folderName" autoComplete="off" type="text" placeholder="Enter Folder Name ..." value={folderName} changeValue={setFolderName} />
                    <div className="mt-4 flex justify-end gap-2">
                        <ButtonCustom
                            size="small"
                            text="Cancel"
                            primary="secondary"
                            handleClick={handleCloseCreateFolderModal}
                        />
                        <ButtonCustom
                            icon={FiFolderPlus}
                            size="small"
                            text={isCreating ? "Creating..." : "Create Folder"}
                            handleClick={handleCreateFolder}
                            primary="primary"
                        />
                    </div>
                </div>
            </Modal>
        </>
    );
}
