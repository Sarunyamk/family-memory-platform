import type { MainNavId } from "@/lib/constants/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PREVIEW_NAV_ITEMS } from "../constants/preview-content";

export function PreviewAcceptanceCard({ activeNav }: { activeNav: MainNavId }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>ตรวจรับ UI slice 0</CardTitle>
        <CardDescription>
          ตรวจที่ 360px, 390px, 768px และ 1440px: เมนูหลักต้องใช้งานด้วยคีย์บอร์ดได้ ไม่มี horizontal overflow
          และสถานะ active ต้องมี aria-current พร้อมตัวบอกที่ไม่ใช่สีอย่างเดียว
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-2">
          {PREVIEW_NAV_ITEMS.map((item) => (
            <Badge key={item.id} tone={item.id === activeNav ? "primary" : "neutral"}>
              {item.label}
            </Badge>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
