import { v2 as cloudinary } from "cloudinary";
import { NextResponse } from "next/server";

cloudinary.config({
    cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function GET(
    _request: Request,
    { params }: { params: Promise<{ root_folder: string }> }
) {
    try {
        const { root_folder } = await params;
        const result = await cloudinary.api.sub_folders(root_folder);
        return NextResponse.json(result.folders);
    } catch (error: unknown) {
        console.error("Fetch Cloudinary folders failed:", error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : "Failed to fetch folders" },
            { status: 500 }
        );
    }
}
