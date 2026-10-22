import {AttachmentType} from "../../types_enum/chat/AttachmentType";
export interface Attachment {
    id: number;
    fileUrl: string;
    fileName: string;
    type: AttachmentType;
}