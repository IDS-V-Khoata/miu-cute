import { v2 as cloudinary } from "cloudinary";
import { NextResponse, NextRequest } from "next/server";

cloudinary.config({
    cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function GET() {
    try {
        const result = await cloudinary.api.root_folders();
        return NextResponse.json(result.folders);
    } catch (error: unknown) {
        // Log for debugging
        console.error("Fetch Cloudinary folders failed:", error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : "Failed to fetch folders" },
            { status: 500 }
        );
    }
}

function getParentFolderPath(value: unknown): string {
    if (typeof value === "string" && value.trim()) {
        return value.trim();
    }

    if (value && typeof value === "object") {
        const folder = value as { path?: string; name?: string };
        if (typeof folder.path === "string" && folder.path.trim()) {
            return folder.path.trim();
        }
        if (typeof folder.name === "string" && folder.name.trim()) {
            return folder.name.trim();
        }
    }

    return "albums";
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const folderName = (body.folderName ?? body.albumName)?.trim();
        const parentPath = getParentFolderPath(body.rootFolder);

        if (!folderName) {
            return NextResponse.json(
                { error: "folderName is required" },
                { status: 400 }
            );
        }

        const folderPath = `${parentPath}/${folderName}`;
        const result = await cloudinary.api.create_folder(folderPath);

        return NextResponse.json(result);
    } catch (error: unknown) {
        console.error("Create Cloudinary folder failed:", error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : "Failed to create folder" },
            { status: 500 }
        );
    }
}