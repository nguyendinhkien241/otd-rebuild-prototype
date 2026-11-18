import type { OffenseWording } from "./model/types";

// owd-(2k-1) and owd-(2k) belong to osc-000k.
const row = (
	n: number,
	Description: string,
	ynIsActive = true,
	ynDeleted = false,
): OffenseWording => ({
	id: `owd-${String(n).padStart(4, "0")}`,
	fkOffenseID: `osc-${String(Math.ceil(n / 2)).padStart(4, "0")}`,
	Description,
	ynIsActive,
	ynDeleted,
});

export const mockOffenseWordings: OffenseWording[] = [
	row(1, "Speeding - Exceed Speed Limit"),
	row(2, "Speeding - Exceed Speed Limit (Community Safety Zone)"),
	row(3, "Careless Driving"),
	row(4, "Careless Driving - Cause Bodily Harm", false),
	row(5, "Fail to Stop at Stop Sign"),
	row(6, "Fail to Stop at Stop Sign - School Zone"),
	row(7, "Disobey Red Light"),
	row(8, "Fail to Stop at Red Light - Camera"),
	row(9, "Drive Motor Vehicle - Hold/Use Hand-held Device"),
	row(10, "Drive Motor Vehicle - Display Screen Visible"),
	row(11, "Driver Fail to Wear Seat Belt"),
	row(12, "Permit Passenger to Fail to Wear Seat Belt"),
	row(13, "Drive Motor Vehicle - Overweight"),
	row(14, "Drive Motor Vehicle - Axle Overweight"),
	row(15, "Drive Motor Vehicle - No Insurance"),
	row(16, "Fail to Surrender Insurance Card"),
	row(17, "Fail to Display Plate"),
	row(18, "Drive Motor Vehicle - Plate Obscured"),
	row(19, "Test wording A"),
	row(20, "Test wording B", false, true),
];
