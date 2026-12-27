# Independent computer algebra checks for selected central formulas, not proof verification.
import sympy as s
r,th,a,R,u,v,b,t,n,k=s.symbols('r theta a R u v b t n k',positive=True)
x=s.symbols('x',real=True)
def gamma(g,q):
 inv=g.inv();N=len(q)
 return [[[s.simplify(sum(inv[i,l]*(s.diff(g[l,k],q[j])+s.diff(g[l,j],q[k])-s.diff(g[j,k],q[l]))/2 for l in range(N))) for k in range(N)] for j in range(N)] for i in range(N)]
f=s.Function('f')(r);g=s.diag(1,f*f);G=gamma(g,[r,th]);assert s.simplify(G[0][1][1]+f*s.diff(f,r))==0;assert s.simplify(G[1][0][1]-s.diff(f,r)/f)==0
cur=s.diff(G[0][1][1],r)-s.diff(G[0][0][1],th)+sum(G[0][0][c]*G[c][1][1]-G[0][1][c]*G[c][0][1] for c in range(2));assert s.simplify(cur+f*s.diff(f,r,2))==0
for F,K in [(r,0),(R*s.sin(r/R),1/R**2),(R*s.sinh(r/R),-1/R**2),(a*r**2,-2/r**2)]:assert s.simplify(-s.diff(F,r,2)/F-K)==0
G0=gamma(s.diag(1,r*r),[r,th]);V=s.Matrix([s.cos(th),-s.sin(th)/r]);
for j,q in enumerate([r,th]):
 for i in range(2):assert s.simplify(s.diff(V[i],q)+sum(G0[i][j][k]*V[k] for k in range(2)))==0
U=r**n*s.cos(k*th);H=s.Matrix(2,2,lambda i,j:s.diff(U,[r,th][i],[r,th][j])-sum(G0[l][i][j]*s.diff(U,[r,th][l]) for l in range(2)));assert s.simplify(H[0,0]+H[1,1]/r**2-(n*n-k*k)*r**(n-2)*s.cos(k*th))==0
G1=gamma(s.Matrix([[1+v*v,u*v],[u*v,u*u]]),[u,v]);assert G1[1][0][1]==1/u and G1[1][1][0]==1/u
assert all(G1[i][j][k]==0 for i in range(2) for j in range(2) for k in range(2) if (i,j,k) not in [(1,0,1),(1,1,0)])
rr=s.sqrt(v*v*t*t+b*b); assert s.simplify(s.diff(rr,t,2)-b*b*v*v/rr**3)==0
assert s.simplify(gamma(s.Matrix([[9*u**4]]),[u])[0][0][0]-2/u)==0
print('Selected formulas checked: warped connection and curvature, 4 special curvatures, constant polar field, Hessian trace, mixed chart, geodesic, nonlinear 1D chart.')
