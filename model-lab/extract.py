import cv2, json, numpy as np, os
base='model-lab/refs'
out={}

def save_mask(name, mask):
    cv2.imwrite(f'model-lab/compare/{name}_refmask.png', mask)

# ---------- Staph: biggest cluster of round cells ----------
im=cv2.imread(f'{base}/staph.jpg')
g=cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
# remove scale bar / labels area
g2=g.copy(); g2[455:,:]=0
_, th=cv2.threshold(g2, 42, 255, cv2.THRESH_BINARY)
th=cv2.morphologyEx(th, cv2.MORPH_CLOSE, np.ones((9,9),np.uint8))
n, lab, stats, cent=cv2.connectedComponentsWithStats(th)
idx=max(range(1,n), key=lambda i: stats[i,cv2.CC_STAT_AREA])
mask=(lab==idx).astype(np.uint8)*255
x,y,w,h=cv2.boundingRect(mask)
mask=mask[y:y+h,x:x+w]
save_mask('staph', mask)
crop=im[y:y+h,x:x+w]
cv2.imwrite('model-lab/compare/staph_refcrop.png', crop)
# Hough circles inside cluster
blur=cv2.GaussianBlur(cv2.cvtColor(crop,cv2.COLOR_BGR2GRAY),(7,7),1.4)
circles=cv2.HoughCircles(blur, cv2.HOUGH_GRADIENT, dp=1.2, minDist=24,
                         param1=80, param2=22, minRadius=15, maxRadius=34)
cs=[]
if circles is not None:
    for cx,cy,r in circles[0]:
        if 0<=cx<w and 0<=cy<h:
            cs.append([float(cx/w*2-1), float(-(cy/h*2-1)), float(r/((w+h)/4))])
out['staph']={'bbox':[x,y,w,h],'circles':cs}
print('staph cluster',w,h,'circles',len(cs))

# ---------- E. coli: central rod ----------
im=cv2.imread(f'{base}/ecoli.jpg')
g=cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
# central vertical rod roughly x 245..355 y 50..215
crop=g[45:220,235:370]
# body darker than background
_, th=cv2.threshold(crop, 105, 255, cv2.THRESH_BINARY_INV)
th=cv2.morphologyEx(th, cv2.MORPH_CLOSE, np.ones((7,7),np.uint8))
n,lab,stats,cent=cv2.connectedComponentsWithStats(th)
idx=max(range(1,n), key=lambda i: stats[i,cv2.CC_STAT_AREA])
mask=(lab==idx).astype(np.uint8)*255
x,y,w,h=cv2.boundingRect(mask); mask=mask[y:y+h,x:x+w]
save_mask('ecoli',mask)
cv2.imwrite('model-lab/compare/ecoli_refcrop.png', crop[y:y+h,x:x+w])
out['ecoli']={'aspect':float(max(w,h)/min(w,h)),'bbox':[int(x+235),int(y+45),int(w),int(h)]}
print('ecoli',w,h,'aspect',max(w,h)/min(w,h))

# ---------- Spirillum: purple body on pink ----------
im=cv2.imread(f'{base}/spirillum.jpg')
b,gc,r=cv2.split(im)
mask=(((b.astype(int)-gc.astype(int))>18)&((r.astype(int)-gc.astype(int))>12)).astype(np.uint8)*255
mask=cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((5,5),np.uint8))
n,lab,stats,cent=cv2.connectedComponentsWithStats(mask)
idx=max(range(1,n), key=lambda i: stats[i,cv2.CC_STAT_AREA])
m=(lab==idx).astype(np.uint8)*255
x,y,w,h=cv2.boundingRect(m); m=m[y:y+h,x:x+w]
save_mask('spirillum',m)
cv2.imwrite('model-lab/compare/spirillum_refcrop.png', im[y:y+h,x:x+w])
out['spirillum']={'bbox':[int(x),int(y),int(w),int(h)],'aspect':float(w/h)}
print('spirillum',w,h,'aspect',w/h)

# ---------- Amoeba: difference from background ----------
im=cv2.imread(f'{base}/amoeba.jpg')
g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
bg=cv2.medianBlur(g,101)
diff=cv2.absdiff(g,bg)
_,m=cv2.threshold(diff,7,255,cv2.THRESH_BINARY)
m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((15,15),np.uint8))
m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5),np.uint8))
n,lab,stats,cent=cv2.connectedComponentsWithStats(m)
idx=max(range(1,n), key=lambda i: stats[i,cv2.CC_STAT_AREA])
m=(lab==idx).astype(np.uint8)*255
# fill holes
cnts,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
filled=np.zeros_like(m); cv2.drawContours(filled,cnts,-1,255,-1)
x,y,w,h=cv2.boundingRect(filled)
crop=filled[y:y+h,x:x+w]
save_mask('amoeba',crop)
cv2.imwrite('model-lab/compare/amoeba_refcrop.png', im[y:y+h,x:x+w])
cnt=max(cnts,key=cv2.contourArea)
peri=cv2.arcLength(cnt,True)
approx=cv2.approxPolyDP(cnt,0.0035*peri,True).reshape(-1,2)
pts=[[float((px-x)/w*2-1), float(-((py-y)/h*2-1))] for px,py in approx]
out['amoeba']={'bbox':[int(x),int(y),int(w),int(h)],'contour':pts}
print('amoeba',w,h,'points',len(pts))

# ---------- Volvox: colony outer circle ----------
im=cv2.imread(f'{base}/volvox.jpg')
hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV)
sat=hsv[:,:,1]
_,m=cv2.threshold(sat,26,255,cv2.THRESH_BINARY)
m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((31,31),np.uint8))
n,lab,stats,cent=cv2.connectedComponentsWithStats(m)
idx=max(range(1,n), key=lambda i: stats[i,cv2.CC_STAT_AREA])
m=(lab==idx).astype(np.uint8)*255
cnts,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
cnt=max(cnts,key=cv2.contourArea)
(x,y),rad=cv2.minEnclosingCircle(cnt)
x,y,w,h=int(x-rad),int(y-rad),int(rad*2),int(rad*2)
mask=np.zeros(im.shape[:2],np.uint8); cv2.circle(mask,(int(x+rad),int(y+rad)),int(rad),255,-1)
mask=mask[max(0,y):y+h,max(0,x):x+w]
save_mask('volvox',mask)
cv2.imwrite('model-lab/compare/volvox_refcrop.png', im[max(0,y):y+h,max(0,x):x+w])
out['volvox']={'bbox':[int(x),int(y),int(w),int(h)],'aspect':1.0,'radius':float(rad)}
print('volvox',w,h,'radius',rad)

json.dump(out,open('model-lab/contours.json','w'),indent=1)
print('saved model-lab/contours.json')
