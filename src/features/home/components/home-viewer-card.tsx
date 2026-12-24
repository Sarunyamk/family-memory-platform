import { SignOutButton } from "@/features/auth/components/sign-out-button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export type HomeViewerCardProps = {
  username: string;
  displayName: string;
};

export function HomeViewerCard({ username, displayName }: HomeViewerCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">เข้าสู่ระบบแล้ว</CardTitle>
        <CardDescription>บัญชีของคุณพร้อมใช้งานบนอุปกรณ์นี้</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        <p className="text-body text-foreground">
          ชื่อเข้าใช้: <span className="font-semibold">{username}</span>
        </p>
        <p className="text-meta text-muted">ชื่อที่แสดง: {displayName}</p>
        <p className="text-meta text-muted">พื้นที่ครอบครัว แผนผัง และความทรงจำจะตามมาในขั้นถัดไป</p>
      </CardContent>
      <CardFooter>
        <SignOutButton />
      </CardFooter>
    </Card>
  );
}
