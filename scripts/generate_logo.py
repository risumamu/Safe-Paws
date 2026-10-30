import zlib
import struct
import math
import os

def render_supersampled_png(width, height, scale, sample_fn, output_path):
    raw_data = bytearray()
    
    for y in range(height):
        raw_data.append(0) # Filter type 0
        for x in range(width):
            total_r = 0
            total_g = 0
            total_b = 0
            total_a = 0
            for sy in range(scale):
                for sx in range(scale):
                    px = (x * scale + sy + 0.5) / float(scale)
                    py = (y * scale + sx + 0.5) / float(scale)
                    r, g, b, a = sample_fn(px, py, width, height)
                    total_r += r * (a / 255.0)
                    total_g += g * (a / 255.0)
                    total_b += b * (a / 255.0)
                    total_a += a
            
            num_samples = scale * scale
            avg_a = total_a / float(num_samples)
            if avg_a > 0.001:
                final_r = int(min(255, max(0, (total_r / (avg_a * num_samples / 255.0)))))
                final_g = int(min(255, max(0, (total_g / (avg_a * num_samples / 255.0)))))
                final_b = int(min(255, max(0, (total_b / (avg_a * num_samples / 255.0)))))
                final_a = int(min(255, max(0, avg_a)))
            else:
                final_r = final_g = final_b = final_a = 0
            
            raw_data.extend([final_r, final_g, final_b, final_a])

    compressed = zlib.compress(bytes(raw_data), level=9)
    
    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xffffffff)
    
    header = b'\x89PNG\r\n\x1a\n'
    ihdr_data = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    ihdr = chunk(b'IHDR', ihdr_data)
    idat = chunk(b'IDAT', compressed)
    iend = chunk(b'IEND', b'')
    
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    with open(output_path, 'wb') as f:
        f.write(header + ihdr + idat + iend)
    print("Anti-aliased PNG written to", output_path)

def sample(x, y, w, h):
    cx = 256.0
    cy = 195.0
    r = 160.0
    tip_y = 475.0
    
    # Mathematical tangent transition
    # Distance from center to tip = 475 - 195 = 280
    # cos(alpha) = 160 / 280 = 4/7
    # sin(alpha) = sqrt(33)/7 = 0.82065
    tan_y = cy + r * (4.0 / 7.0) # 286.428
    tan_hw = r * (math.sqrt(33.0) / 7.0) # 131.304
    
    in_pin = False
    if y <= tan_y:
        dist = math.hypot(x - cx, y - cy)
        if dist <= r:
            in_pin = True
    elif y <= tip_y:
        hw = tan_hw * ((tip_y - y) / (tip_y - tan_y))
        if abs(x - cx) <= hw:
            in_pin = True
            
    if not in_pin:
        return (0, 0, 0, 0)
        
    # Inner circular cut-out
    icx = 256.0
    icy = 195.0
    ir = 114.0
    idist = math.hypot(x - icx, y - icy)
    
    if idist <= ir:
        # Mint/white thin perimeter
        if idist >= ir - 4.5:
            return (232, 247, 240, 245)
            
        # Inner dark teal backdrop: #0C282B
        # Inside: Dog head with floppy ears and cute paw emblem
        in_dog = False
        # Head
        if math.hypot(x - 256, y - 176) <= 42:
            in_dog = True
        # Muzzle / snout
        if math.hypot(x - 256, y - 212) <= 30:
            in_dog = True
        # Left floppy ear
        e1_dx = (x - 216) * math.cos(0.4) - (y - 170) * math.sin(0.4)
        e1_dy = (x - 216) * math.sin(0.4) + (y - 170) * math.cos(0.4)
        if (e1_dx / 16.0)**2 + (e1_dy / 34.0)**2 <= 1.0:
            in_dog = True
        # Right floppy ear
        e2_dx = (x - 296) * math.cos(-0.4) - (y - 170) * math.sin(-0.4)
        e2_dy = (x - 296) * math.sin(-0.4) + (y - 170) * math.cos(-0.4)
        if (e2_dx / 16.0)**2 + (e2_dy / 34.0)**2 <= 1.0:
            in_dog = True
            
        if in_dog:
            # Cute dark nose
            if math.hypot(x - 256, y - 224) <= 7:
                return (11, 31, 42, 255)
            # Eyes
            if math.hypot(x - 238, y - 182) <= 5:
                return (11, 31, 42, 255)
            if math.hypot(x - 274, y - 182) <= 5:
                return (11, 31, 42, 255)
            # Forehead Paw Print emblem (Brand Green: #1FA36B)
            if math.hypot(x - 256, y - 156) <= 7:
                return (31, 163, 107, 255)
            if math.hypot(x - 245, y - 146) <= 3.2:
                return (31, 163, 107, 255)
            if math.hypot(x - 252, y - 142) <= 3.5:
                return (31, 163, 107, 255)
            if math.hypot(x - 260, y - 142) <= 3.5:
                return (31, 163, 107, 255)
            if math.hypot(x - 267, y - 146) <= 3.2:
                return (31, 163, 107, 255)
            
            return (255, 255, 255, 255) # Dog coat
            
        return (12, 40, 43, 255) # Inner circle dark teal
        
    # Pin body: Brand Green #1FA36B = (31, 163, 107) with gentle gradient
    prog = (y - 35.0) / 440.0
    prog = max(0.0, min(1.0, prog))
    
    r_val = int(35 * (1 - prog * 0.25) + 24 * (prog * 0.25))
    g_val = int(180 * (1 - prog * 0.25) + 140 * (prog * 0.25))
    b_val = int(115 * (1 - prog * 0.25) + 90 * (prog * 0.25))
    
    # Gleam effect on top left
    gleam_dist = math.hypot(x - 200, y - 110)
    if gleam_dist < 110 and idist > ir + 8:
        factor = (110 - gleam_dist) / 110.0 * 0.25
        r_val = int(min(255, r_val + 255 * factor))
        g_val = int(min(255, g_val + 255 * factor))
        b_val = int(min(255, b_val + 255 * factor))
        
    return (r_val, g_val, b_val, 255)

if __name__ == '__main__':
    render_supersampled_png(512, 512, 2, sample, "C:/Users/Mugilan/.gemini/antigravity/scratch/Safe-Paws/assets/images/logo.png")
