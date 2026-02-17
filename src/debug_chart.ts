
import { format, getHours, isSameDay, parseISO, subDays, eachDayOfInterval } from 'date-fns';

const logs = [
    {
        id: '1',
        date: '2026-02-16', // Today
        minutes: 180,
        createdAt: '2026-02-16T11:00:00.000Z',
        startTime: '11:00',
        endTime: '14:00',
        category: 'Test'
    }
];

const today = new Date('2026-02-16T12:00:00'); // Fixed "today" for simulation

function calculateChartData() {
      const data = new Array(24).fill(0).map((_, i) => ({
        name: `${i}時`,
        minutes: 0,
        hour: i,
        fullDate: format(today, 'yyyy-MM-dd'),
      }));

      // Simulate today filter (assuming logs are already today)
      const todayLogs = logs;
      
      todayLogs.forEach((log) => {
        let startH: number, startM: number, endH: number, endM: number;

        // 1. Determine Start/End Times
        if (log.startTime && log.endTime) {
            console.log("Using Explicit Times:", log.startTime, log.endTime);
            [startH, startM] = log.startTime.split(':').map(Number);
            [endH, endM] = log.endTime.split(':').map(Number);
        } else {
            console.log("Using Fallback");
            // Fallback: Start at createdAt, End after 'minutes'
            const createdAt = parseISO(log.createdAt);
            startH = getHours(createdAt);
            startM = createdAt.getMinutes();
            
            const endDate = new Date(createdAt);
            endDate.setMinutes(endDate.getMinutes() + log.minutes);
            endH = getHours(endDate);
            endM = endDate.getMinutes();
            
            // Handle day overflow (keep it simple for 1day view, cap at 23:59)
            if (endDate.getDate() !== createdAt.getDate()) {
                endH = 23; 
                endM = 59;
            }
        }

        console.log(`Distribution: Start ${startH}:${startM} -> End ${endH}:${endM}`);

        // 2. Distribute Minutes
        if (startH === endH) {
            const duration = (endH * 60 + endM) - (startH * 60 + startM);
             if (data[startH]) data[startH].minutes += duration;
        } else {
            // First hour
            const firstHour = (60 - startM);
            console.log(`  Hour ${startH}: +${firstHour}`);
            if (data[startH]) data[startH].minutes += firstHour;
            
            // Middle hours
            for (let h = startH + 1; h < endH; h++) {
                console.log(`  Hour ${h}: +60`);
                if (data[h]) data[h].minutes += 60;
            }
            
            // Last hour
            const lastHour = endM;
            console.log(`  Hour ${endH}: +${lastHour}`);
            if (data[endH]) data[endH].minutes += lastHour;
        }
      });
      return data;
}

const result = calculateChartData();
console.log("Result for 11, 12, 13, 14:", 
    result.slice(11, 15).map(d => `${d.hour}時: ${d.minutes}分`)
);
